POLICY = {
    "default-src": "'none'", "script-src": "'self'", "style-src": "'none'", "img-src": "'self' data:",
    "connect-src": "'self'", "form-action": "'self'", "base-uri": "'none'", "frame-ancestors": "'none'",
    "object-src": "'none'",
}

def policy(**overrides):
    rules = {**POLICY, **{name.replace("_", "-"): value for name, value in overrides.items()}}
    return "; ".join(name + " " + value for name, value in rules.items())

class ContentSecurityPolicyMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response.headers.setdefault("Content-Security-Policy", policy())
        return response
