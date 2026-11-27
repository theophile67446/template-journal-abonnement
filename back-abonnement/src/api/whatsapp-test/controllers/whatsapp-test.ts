import { sendWhatsAppTemplateMessage } from "../../../utils/whatsapp";

export default {
  async test(ctx: any) {
    const { phoneNumber } = ctx.request.body as { phoneNumber?: string };

    if (!phoneNumber || typeof phoneNumber !== "string" || phoneNumber.trim().length < 9) {
      return ctx.badRequest("Numéro de téléphone requis (format international)");
    }

    try {
      const result = await sendWhatsAppTemplateMessage({
        to: phoneNumber.trim(),
        templateName: "new_edition_highlight",
        languageCode: "fr",
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: "Admin Test" },
              { type: "text", text: "Cameroon Tribune" },
              { type: "text", text: "Édition de test" },
              { type: "text", text: new Date().toLocaleDateString("fr-FR") },
            ],
          },
          {
            type: "button",
            sub_type: "url",
            index: "0",
            parameters: [
              { type: "text", text: "https://srv1603650.hstgr.cloud/espace-abonne/kiosque" },
            ],
          },
        ],
      });

      if (result.success) {
        return ctx.send({ success: true, messageId: result.messageId });
      }

      return ctx.send({ success: false, error: result.error || "Erreur inconnue" });
    } catch (error: any) {
      return ctx.send({
        success: false,
        error: error?.message || "Erreur serveur lors du test WhatsApp",
      });
    }
  },
};
