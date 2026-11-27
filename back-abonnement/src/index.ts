import type { Core } from '@strapi/strapi';
import { registerPdfLinearizeLifecycle } from './utils/pdf-linearize-lifecycle';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    registerPdfLinearizeLifecycle(strapi);
  },

  bootstrap({ strapi }: { strapi: Core.Strapi }) {
    if (process.env.PDF_LINEARIZE_ON_UPLOAD === 'false') {
      strapi.log.info('[pdf-linearize] linearisation à l\'upload désactivée.');
    } else {
      strapi.log.info('[pdf-linearize] linearisation PDF à l\'upload activée (qpdf).');
    }
  },
};
