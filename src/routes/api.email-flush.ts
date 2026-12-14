// Cron endpoint: flush queued notification emails.
// Call every few minutes (cron-job.org / Vercel Cron) with header
// x-cron-secret: <EMAIL_CRON_SECRET>. No secret set = endpoint locked.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/email-flush")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.EMAIL_CRON_SECRET;
        if (!secret || request.headers.get("x-cron-secret") !== secret) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { flushEmailOutbox } = await import("@/lib/email.server");
        const result = await flushEmailOutbox(100);
        return Response.json(result);
      },
    },
  },
});
