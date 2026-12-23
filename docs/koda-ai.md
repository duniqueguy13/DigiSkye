# Kodă Dragon AI

Kodă Dragon AI is a mobile-ready AWS Bedrock API for conversational text and
image requests. The first implementation intentionally does not deploy cloud
resources and does not use committed credentials.

## API

- `POST /api/koda/chat`: streaming text conversation. Requires a DigiSkye
  session. Accepts 1-12 messages and returns Server-Sent Events.
- `POST /api/koda/image`: image request. Requires a DigiSkye session. Set
  `KODA_IMAGE_MODEL_ID` to an enabled Bedrock image model.
- `KODA_TEXT_MODEL_ID`: optional text model override. The default is
  `us.amazon.nova-micro-v1:0`.

## AWS

- Regional services use `us-east-2`.
- AWS credentials come from the standard AWS SDK credential chain.
- Do not store AWS credentials, private keys, or `.env` files in source control.
- Cloud deployment and paid resources require explicit founder approval.

## Safety

Kodă uses the selected model's default behavior. It does not create custom
prompts that promise unrestricted or harmful behavior. Applications must add
product-specific moderation and legal review before public deployment.
