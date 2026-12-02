from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeout
from dataclasses import dataclass, field
import ipaddress
import re
import socket
from urllib.parse import urlsplit, urlunsplit

from ..config import get_settings

MAX_URL_LENGTH = 2048
ALLOWED_SCHEMES = {"http", "https"}
BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata",
    "instance-data",
}
BLOCKED_SUFFIXES = (".local", ".internal", ".localhost", ".home.arpa")
URL_PATTERN = re.compile(r"https?://[^\s<>\"'）)】\]]+", re.IGNORECASE)


class URLValidationError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class URLFacts:
    original: str
    normalized: str
    scheme: str
    host: str
    ascii_host: str
    port: int | None
    path: str
    query: str
    is_ip_literal: bool
    is_punycode: bool
    has_userinfo: bool
    host_length: int
    label_count: int
    resolved_ips: list[str] = field(default_factory=list)
    dns_resolved: bool = False
    dns_error: str | None = None


def _resolve_host_ips(host: str, port: int) -> tuple[list[str], str | None]:
    settings = get_settings()
    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            future = pool.submit(
                socket.getaddrinfo,
                host,
                port,
                socket.AF_UNSPEC,
                socket.SOCK_STREAM,
            )
            records = future.result(timeout=settings.dns_timeout_seconds)
    except FutureTimeout:
        return [], "DNS 解析超时"
    except (socket.gaierror, OSError) as exc:
        return [], f"DNS 解析失败：{exc}"
    ips: list[str] = []
    for record in records:
        address = record[4][0]
        if address not in ips:
            ips.append(address)
    return ips, None


def _is_global_ip(value: str) -> bool:
    try:
        ip = ipaddress.ip_address(value)
    except ValueError:
        return False
    return ip.is_global


def validate_public_url(raw_url: str) -> URLFacts:
    value = (raw_url or "").strip()
    if not value:
        raise URLValidationError("empty_url", "请输入要检测的网址。")
    if len(value) > MAX_URL_LENGTH:
        raise URLValidationError("url_too_long", f"网址长度不能超过 {MAX_URL_LENGTH} 个字符。")
    if any(ch.isspace() for ch in value):
        raise URLValidationError("url_whitespace", "网址中不能包含空白字符。")

    parsed = urlsplit(value)
    if parsed.scheme.lower() not in ALLOWED_SCHEMES:
        raise URLValidationError("invalid_scheme", "仅支持 http:// 或 https:// 开头的网址。")
    if not parsed.hostname:
        raise URLValidationError("missing_host", "网址缺少有效域名。")
    if parsed.username or parsed.password:
        raise URLValidationError("userinfo_not_allowed", "网址中不能包含用户名或密码信息。")

    host = parsed.hostname.lower().rstrip(".")
    if host in BLOCKED_HOSTNAMES or host.endswith(BLOCKED_SUFFIXES):
        raise URLValidationError("blocked_host", "该地址指向本机或内部网络，已拒绝分析。")

    is_ip_literal = False
    resolved_ips: list[str] = []
    dns_error: str | None = None
    try:
        ip = ipaddress.ip_address(host)
        is_ip_literal = True
        if not ip.is_global:
            raise URLValidationError("private_address", "该网址指向私有、保留或本机地址，已拒绝分析。")
        resolved_ips = [host]
    except ValueError:
        pass

    try:
        ascii_host = host.encode("idna").decode("ascii")
    except UnicodeError as exc:
        raise URLValidationError("invalid_idna", "域名编码无效，无法分析。") from exc

    is_punycode = any(label.startswith("xn--") for label in ascii_host.split("."))
    settings = get_settings()
    if not is_ip_literal and settings.enable_dns_check:
        resolved_ips, dns_error = _resolve_host_ips(ascii_host, parsed.port or 443)
        for address in resolved_ips:
            if not _is_global_ip(address):
                raise URLValidationError("private_dns", "域名解析到了私有或保留地址，已拒绝分析。")

    normalized = urlunsplit(
        (
            parsed.scheme.lower(),
            ascii_host + (f":{parsed.port}" if parsed.port else ""),
            parsed.path or "/",
            parsed.query,
            "",
        )
    )
    return URLFacts(
        original=value,
        normalized=normalized,
        scheme=parsed.scheme.lower(),
        host=host,
        ascii_host=ascii_host,
        port=parsed.port,
        path=parsed.path or "/",
        query=parsed.query,
        is_ip_literal=is_ip_literal,
        is_punycode=is_punycode,
        has_userinfo=bool(parsed.username or parsed.password),
        host_length=len(ascii_host),
        label_count=len([part for part in ascii_host.split(".") if part]),
        resolved_ips=resolved_ips,
        dns_resolved=bool(resolved_ips),
        dns_error=dns_error,
    )


def extract_urls(text: str) -> list[str]:
    matches = URL_PATTERN.findall(text or "")
    cleaned: list[str] = []
    for match in matches:
        value = match.rstrip(".,;:!?，。；：！？、")
        if value and value not in cleaned:
            cleaned.append(value)
    return cleaned


def extract_phone_numbers(text: str) -> list[str]:
    pattern = re.compile(r"(?<!\d)(?:\+?86[\s-]?)?1[3-9]\d{9}(?!\d)")
    values = []
    for match in pattern.findall(text or ""):
        if match not in values:
            values.append(match)
    return values
