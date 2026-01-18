import path from "path";
import fs from "fs";
import swaggerUi from "swagger-ui-express";
import type { Express, Request, Response } from "express";
import yaml from "js-yaml";

function resolveSchemaPath(): string {
  const candidates = [
    path.join(process.cwd(), "swagger", "schema.yml"),
    path.join(__dirname, "..", "..", "swagger", "schema.yml"),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error("swagger/schema.yml not found");
  return found;
}

function applyWhatsAppOverlay(spec: any) {
  spec.tags = spec.tags ?? [];
  if (!spec.tags.find((t: any) => t?.name === "whatsapp")) {
    spec.tags.push({ name: "whatsapp", description: "WhatsApp integration via Twilio" });
  }

  spec.components = spec.components ?? {};
  spec.components.schemas = spec.components.schemas ?? {};
  const S = spec.components.schemas;

  // ===== Schemas =====
  S.SendOtpRequest = {
    type: "object",
    required: ["phone_number"],
    properties: {
      phone_number: { type: "string", example: "+972501234567", description: "E.164 format" },
    },
  };

  S.VerifyOtpRequest = {
    type: "object",
    required: ["phone_number", "otp"],
    properties: {
      phone_number: { type: "string", example: "+972501234567", description: "E.164 format" },
      otp: { type: "string", example: "123456", description: "6-digit code" },
    },
  };

  S.ConnectAgentRequest = {
    type: "object",
    required: ["phone_number", "agent_id"],
    properties: {
      phone_number: { type: "string", example: "+972501234567" },
      agent_id: { type: "string", example: "550e8400-e29b-41d4-a716-446655440000" },
    },
  };

  S.WhatsAppConnection = {
    type: "object",
    properties: {
      id: { type: "integer", example: 12 },
      userId: { type: "string", format: "uuid" },
      agentId: { type: ["string", "null"], example: "550e8400-e29b-41d4-a716-446655440000" },
      phoneNumber: { type: "string", example: "+972501234567" },
      twilioPhone: { type: "string", example: "+14155238886" },
      isVerified: { type: "boolean", example: true },
      createdAt: { type: "string", format: "date-time" },
      updatedAt: { type: "string", format: "date-time" },
    },
  };

  S.WhatsAppConnectionsListResponse = {
    type: "object",
    properties: {
      count: { type: "integer", example: 1 },
      max_allowed: { type: "integer", example: 3 },
      results: {
        type: "array",
        items: { $ref: "#/components/schemas/WhatsAppConnection" },
      },
    },
  };

  S.TwilioWebhookRequest = {
    type: "object",
    properties: {
      From: { type: "string", example: "whatsapp:+972501234567" },
      To: { type: "string", example: "whatsapp:+14155238886" },
      Body: { type: "string", example: "Hello, what are your hours?" },
      MessageSid: { type: "string", example: "SM1234567890abcdef" },
      ProfileName: { type: "string", example: "John Doe" },
    },
  };

  // ===== Security (תתאים לשם שיש לך ב-schema) =====
  // אם אצלך מוגדר cookieAuth/bearerAuth — תחליף כאן.
  const authSecurity = spec.components?.securitySchemes?.cookieAuth
    ? [{ cookieAuth: [] }]
    : spec.components?.securitySchemes?.bearerAuth
      ? [{ bearerAuth: [] }]
      : undefined;

  spec.paths = spec.paths ?? {};

  // ===== Paths =====
  spec.paths["/api/whatsapp/send-otp/"] = {
    post: {
      tags: ["whatsapp"],
      operationId: "whatsapp_send_otp",
      summary: "Send OTP to WhatsApp number",
      description:
        "Send a 6-digit OTP verification code to the specified WhatsApp number via Twilio.\n\nFeatures:\n- OTP stored in Redis (5 minutes)\n- Rate limited: 60 seconds between requests",
      security: authSecurity,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/SendOtpRequest" },
            examples: {
              sendOtp: { value: { phone_number: "+972501234567" } },
            },
          },
        },
      },
      responses: {
        "200": { description: "OTP sent successfully" },
        "400": { description: "Invalid input" },
        "429": { description: "Rate limited" },
        "503": { description: "WhatsApp service not configured" },
      },
    },
  };

  spec.paths["/api/whatsapp/verify-otp/"] = {
    post: {
      tags: ["whatsapp"],
      operationId: "whatsapp_verify_otp",
      summary: "Verify OTP for phone number",
      description:
        "Verify the OTP code sent to the WhatsApp number.\n\nRules:\n- OTP expires after 5 minutes\n- Max 3 attempts per OTP\n- After 3 failed attempts OTP is invalidated",
      security: authSecurity,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/VerifyOtpRequest" },
            examples: {
              verifyOtp: { value: { phone_number: "+972501234567", otp: "123456" } },
            },
          },
        },
      },
      responses: {
        "200": { description: "Phone number verified successfully" },
        "400": { description: "Invalid OTP, expired, or too many attempts" },
        "403": { description: "OTP belongs to different user" },
      },
    },
  };

  spec.paths["/api/whatsapp/connections/"] = {
    get: {
      tags: ["whatsapp"],
      operationId: "whatsapp_connections_list",
      summary: "List user WhatsApp connections",
      description:
        "Get all WhatsApp connections for the authenticated user.\n\nLimits:\n- Maximum 3 connections per user\n- Response includes count and max allowed",
      security: authSecurity,
      responses: {
        "200": {
          description: "List of WhatsApp connections",
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/WhatsAppConnectionsListResponse" } },
          },
        },
        "401": { description: "Authentication required" },
      },
    },
  };

  spec.paths["/api/whatsapp/connections/{connection_id}/"] = {
    delete: {
      tags: ["whatsapp"],
      operationId: "whatsapp_connection_delete",
      summary: "Delete WhatsApp connection",
      security: authSecurity,
      parameters: [
        {
          name: "connection_id",
          in: "path",
          required: true,
          schema: { type: "integer" },
          description: "Connection id",
        },
      ],
      responses: {
        "204": { description: "Deleted" },
        "404": { description: "Not found" },
      },
    },
  };

  spec.paths["/api/whatsapp/webhook/"] = {
    post: {
      tags: ["whatsapp"],
      operationId: "whatsapp_webhook",
      summary: "Receive incoming WhatsApp messages from Twilio",
      description: `
  Webhook endpoint for receiving incoming WhatsApp messages from Twilio.
  
  **Request (Form data from Twilio):**
  - \`From\`: User's WhatsApp number (format: whatsapp:+972501234567)
  - \`To\`: Twilio WhatsApp number (format: whatsapp:+14155238886)
  - \`Body\`: Message content
  
  **Logic:**
  1. Extract phone numbers (remove "whatsapp:" prefix)
  2. Find connection by BOTH user_phone AND twilio_phone
  3. If no connection found → return empty 200 (ignore message)
  4. Load conversation history from Twilio
  5. Call agent API with message + history
  6. Return TwiML response
  
  **Note:** This endpoint is called by Twilio and does not require authentication.
  `.trim(),
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/TwilioWebhookRequest" },
            examples: {
              twilioWebhook: {
                value: {
                  From: "whatsapp:+972501234567",
                  To: "whatsapp:+14155238886",
                  Body: "Hello, what are your hours?",
                  MessageSid: "SM1234567890abcdef",
                  ProfileName: "John Doe",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "TwiML response with agent reply" },
      },
    },
  };

  spec.paths["/api/whatsapp/connect-agent/"] = {
    post: {
      tags: ["whatsapp"],
      operationId: "whatsapp_connect_agent",
      summary: "Connect an agent to WhatsApp",
      description:
        "Connect an agent to a user's verified WhatsApp phone number.\n\nPrerequisite: phone must be verified first (send-otp + verify-otp).",
      security: authSecurity,
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ConnectAgentRequest" },
            examples: {
              connectAgent: { value: { phone_number: "+972501234567", agent_id: "550e8400-e29b-41d4-a716-446655440000" } },
            },
          },
        },
      },
      responses: {
        "200": { description: "Agent connected to existing connection" },
        "201": { description: "Agent connected successfully (new connection)" },
        "400": { description: "Invalid input, phone not verified, or limit reached" },
        "404": { description: "Agent not found" },
        "503": { description: "No Twilio numbers configured" },
      },
    },
  };

  return spec;
}

export function mountSwagger(app: Express) {
  const schemaPath = resolveSchemaPath();

  // להגיש YAML מועשר (בלי לשנות את הקובץ על הדיסק)
  app.get("/api/schema.yml", (_req: Request, res: Response) => {
    const raw = fs.readFileSync(schemaPath, "utf8");
    const spec = yaml.load(raw) as any;
    const enriched = applyWhatsAppOverlay(spec);
    const out = yaml.dump(enriched, { lineWidth: -1 });
    res.type("text/yaml").send(out);
  });

  app.use(
    "/api/docs",
    swaggerUi.serve,
    swaggerUi.setup(undefined, {
      explorer: false,
      swaggerOptions: {
        url: "/api/schema.yml",
        docExpansion: "none",
        deepLinking: true,
        defaultModelsExpandDepth: 1,
        defaultModelExpandDepth: 1,
      },
    })
  );
}
