# BgTool

BgTool is a React + Vite background-removal workspace with a premium dark SaaS interface.

## Included

- Drag-and-drop image upload with PNG, JPG, JPEG, and WEBP validation
- 10 MB file-size limit with clear error states
- Original image preview and dimensions
- Real n8n webhook integration point for background removal
- Transparent result preview with before/after comparison slider
- PNG download with a useful filename
- Responsive navigation, feature sections, use cases, pricing, and FAQ accordion

## Connect the AI workflow

The interface sends the selected image as a `file` multipart form field to the URL configured through `VITE_N8N_WEBHOOK_URL`.

Your n8n workflow should:

1. Receive the multipart upload through a webhook.
2. Validate the file type and size again on the server side.
3. Forward the image to the background-removal provider using credentials stored in n8n.
4. Return the processed transparent PNG as an image response.

The frontend also accepts a JSON response when it contains a data URL in an `image`, `data`, or `result` field. If the webhook is not configured, the interface shows a setup message instead of simulating a processed result.

Copy `.env.example` to your local environment configuration and set the webhook variable before using live processing.
