/**
 * Notifies the platform owner (Voxta CodeLabs) of key events.
 * Swap the `send` implementation for Sendgrid/Resend/SES — the interface is
 * intentionally minimal so that change stays local to this file.
 */

interface OwnerNotification {
  subject: string;
  body: string;
}

async function send(notification: OwnerNotification): Promise<void> {
  const webhookUrl = process.env.OWNER_NOTIFICATION_WEBHOOK; // e.g. a Slack incoming webhook
  const ownerEmail = process.env.OWNER_EMAIL;

  if (webhookUrl) {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: `*${notification.subject}*\n${notification.body}` }),
    }).catch((err) => console.error("[notifications] webhook delivery failed:", err));
    return;
  }

  // Fallback: log so nothing is silently lost in environments without a webhook configured.
  console.log(`[owner-notification] to=${ownerEmail ?? "unset"} :: ${notification.subject}`);
  console.log(notification.body);
}

export const notifyOwner = {
  newUser: (params: { name: string; email: string }) =>
    send({
      subject: "Novo usuário cadastrado — Agente Perito",
      body: `${params.name} (${params.email}) acabou de se cadastrar na plataforma.`,
    }),
  newConsultation: (params: { userId: number; conversationId: number }) =>
    send({
      subject: "Nova sessão de consultoria iniciada",
      body: `Usuário #${params.userId} iniciou a conversa #${params.conversationId} com o Perito IA.`,
    }),
  newContact: (params: { name: string; email: string; message: string }) =>
    send({
      subject: "Nova mensagem de contato",
      body: `${params.name} (${params.email}) enviou:\n\n${params.message}`,
    }),
  newSubscription: (params: { userId: number; plan: string }) =>
    send({
      subject: "Nova assinatura confirmada",
      body: `Usuário #${params.userId} assinou o plano ${params.plan}.`,
    }),
};
