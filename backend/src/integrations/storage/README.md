# Object storage integration

The initial R2 adapter creates server-side signed PUT and GET URLs using the S3 SDK. It does not register HTTP routes, connect an account, or perform uploads by itself. Invoke it only after verifying the authenticated user, exact object key and channel/project access. Do not send R2 credentials to the frontend. The future asset service must generate keys, authorize access, limit file size, verify upload completion, and handle large multipart uploads.

Cloudflare R2 is the default provider. Add a local provider later through the same storage boundary.
