import pytest

from app.core.security import URLValidationError, extract_phone_numbers, extract_urls, validate_public_url


def test_private_ip_is_rejected():
    with pytest.raises(URLValidationError) as exc:
        validate_public_url("http://127.0.0.1/admin")
    assert exc.value.code == "private_address"


def test_localhost_is_rejected():
    with pytest.raises(URLValidationError) as exc:
        validate_public_url("http://localhost:8000")
    assert exc.value.code == "blocked_host"


def test_non_http_scheme_is_rejected():
    with pytest.raises(URLValidationError) as exc:
        validate_public_url("file:///etc/passwd")
    assert exc.value.code == "invalid_scheme"


def test_userinfo_is_rejected():
    with pytest.raises(URLValidationError) as exc:
        validate_public_url("https://user:pass@example.com")
    assert exc.value.code == "userinfo_not_allowed"


def test_punycode_domain_is_marked(monkeypatch):
    monkeypatch.setattr(
        "app.core.security._resolve_host_ips",
        lambda host, port: (["93.184.216.34"], None),
    )
    facts = validate_public_url("https://xn--80ak6aa92e.com/login")
    assert facts.is_punycode is True
    assert facts.dns_resolved is True


def test_dns_private_address_is_rejected(monkeypatch):
    monkeypatch.setattr(
        "app.core.security._resolve_host_ips",
        lambda host, port: (["127.0.0.1"], None),
    )
    with pytest.raises(URLValidationError) as exc:
        validate_public_url("https://example.com")
    assert exc.value.code == "private_dns"


def test_extract_urls_and_phones():
    text = "请访问 https://example.com/a 或联系 19900000000。"
    assert extract_urls(text) == ["https://example.com/a"]
    assert extract_phone_numbers(text) == ["19900000000"]
