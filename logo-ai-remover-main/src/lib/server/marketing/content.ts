// Marketing copy. Claims stay within what the tools do: they clean supported *visible* marks
// from files the user owns or may edit. Nothing here claims to remove SynthID or provenance data.
// Non-English text was machine-assisted and must be reviewed by a native speaker before use.
import { SITE_URL, type Language } from "./config";

export type MessageContent = {
  subject: string;
  preheader?: string;
  heading: string;
  body: string;
  cta: string;
  url: string;
  /** Short form for push notifications and SMS. */
  short: string;
};
export type LocalizedContent = Partial<Record<Language, MessageContent>> & { en: MessageContent };

const IMAGE_URL = `${SITE_URL}/image?utm_source=bellix&utm_medium=marketing&utm_campaign=image`;
const VIDEO_URL = `${SITE_URL}/video?utm_source=bellix&utm_medium=marketing&utm_campaign=video`;

export const TEMPLATES: Record<
  string,
  { label: string; product: "image" | "video" | "general"; content: LocalizedContent }
> = {
  image: {
    label: "Gemini Image Watermark Remover",
    product: "image",
    content: {
      en: {
        subject: "Clean up your Gemini images with Bellix",
        preheader: "Remove the visible Gemini sparkle and keep the original resolution.",
        heading: "Gemini Image Watermark Remover",
        body: "Upload an image you own or are authorised to edit, clean the visible Gemini sparkle in your browser and review the result before you download it. PNG, JPEG and WebP are supported, and the image keeps its original size.",
        cta: "Try Bellix Image Remover",
        url: IMAGE_URL,
        short: "Clean the visible Gemini sparkle from your own images, free on Bellix.",
      },
      es: {
        subject: "Limpia tus imágenes de Gemini con Bellix",
        preheader: "Elimina el destello visible de Gemini y conserva la resolución original.",
        heading: "Eliminador de marca de agua de imágenes de Gemini",
        body: "Sube una imagen que te pertenezca o que tengas permiso para editar, limpia el destello visible de Gemini en tu navegador y revisa el resultado antes de descargarlo. Admite PNG, JPEG y WebP, y la imagen conserva su tamaño original.",
        cta: "Probar el eliminador de imágenes",
        url: IMAGE_URL,
        short: "Limpia el destello visible de Gemini de tus propias imágenes, gratis en Bellix.",
      },
      fr: {
        subject: "Nettoyez vos images Gemini avec Bellix",
        preheader: "Supprimez l'étincelle visible de Gemini en gardant la résolution d'origine.",
        heading: "Suppression du filigrane des images Gemini",
        body: "Importez une image qui vous appartient ou que vous êtes autorisé à modifier, nettoyez l'étincelle visible de Gemini dans votre navigateur et vérifiez le résultat avant de le télécharger. Formats PNG, JPEG et WebP ; l'image garde sa taille d'origine.",
        cta: "Essayer l'outil image",
        url: IMAGE_URL,
        short:
          "Nettoyez l'étincelle visible de Gemini sur vos propres images, gratuitement sur Bellix.",
      },
      de: {
        subject: "Gemini-Bilder mit Bellix bereinigen",
        preheader: "Entfernen Sie das sichtbare Gemini-Symbol bei voller Auflösung.",
        heading: "Gemini-Wasserzeichen aus Bildern entfernen",
        body: "Laden Sie ein Bild hoch, das Ihnen gehört oder das Sie bearbeiten dürfen, entfernen Sie das sichtbare Gemini-Symbol direkt im Browser und prüfen Sie das Ergebnis vor dem Download. Unterstützt werden PNG, JPEG und WebP; die Originalgröße bleibt erhalten.",
        cta: "Bild-Tool ausprobieren",
        url: IMAGE_URL,
        short:
          "Entfernen Sie das sichtbare Gemini-Symbol aus eigenen Bildern – kostenlos bei Bellix.",
      },
      pt: {
        subject: "Limpe suas imagens do Gemini com o Bellix",
        preheader: "Remova o brilho visível do Gemini mantendo a resolução original.",
        heading: "Removedor de marca d'água de imagens do Gemini",
        body: "Envie uma imagem que seja sua ou que você tenha autorização para editar, limpe o brilho visível do Gemini no navegador e confira o resultado antes de baixar. Aceita PNG, JPEG e WebP, e a imagem mantém o tamanho original.",
        cta: "Experimentar o removedor de imagens",
        url: IMAGE_URL,
        short: "Limpe o brilho visível do Gemini das suas próprias imagens, grátis no Bellix.",
      },
      ar: {
        subject: "نظّف صور Gemini باستخدام Bellix",
        preheader: "أزل علامة Gemini المرئية مع الحفاظ على الدقة الأصلية.",
        heading: "أداة إزالة العلامة المائية من صور Gemini",
        body: "ارفع صورة تملكها أو مصرّح لك بتعديلها، وأزل علامة Gemini المرئية داخل المتصفح، وراجع النتيجة قبل تنزيلها. تدعم الأداة صيغ PNG وJPEG وWebP، وتحتفظ الصورة بحجمها الأصلي.",
        cta: "جرّب أداة الصور من Bellix",
        url: IMAGE_URL,
        short: "أزل علامة Gemini المرئية من صورك مجانًا على Bellix.",
      },
      ja: {
        subject: "Bellix で Gemini 画像をきれいに",
        preheader: "Gemini の表示マークを消して、元の解像度のまま保存できます。",
        heading: "Gemini 画像ウォーターマーク除去",
        body: "ご自身が所有する、または編集を許可された画像をアップロードし、ブラウザ上で Gemini の表示マークを除去して、ダウンロード前に仕上がりを確認できます。PNG・JPEG・WebP に対応し、画像サイズは元のまま保たれます。",
        cta: "画像ツールを試す",
        url: IMAGE_URL,
        short: "ご自身の画像から Gemini の表示マークを無料で除去（Bellix）。",
      },
      ko: {
        subject: "Bellix로 Gemini 이미지를 깔끔하게",
        preheader: "원본 해상도를 유지하면서 보이는 Gemini 표시를 제거하세요.",
        heading: "Gemini 이미지 워터마크 제거",
        body: "본인 소유이거나 편집 권한이 있는 이미지를 업로드하고, 브라우저에서 보이는 Gemini 표시를 제거한 뒤 다운로드 전에 결과를 확인하세요. PNG, JPEG, WebP를 지원하며 이미지는 원본 크기를 유지합니다.",
        cta: "이미지 도구 사용해 보기",
        url: IMAGE_URL,
        short: "내 이미지에서 보이는 Gemini 표시를 무료로 제거하세요 (Bellix).",
      },
    },
  },
  video: {
    label: "Gemini / Veo Video Watermark Remover",
    product: "video",
    content: {
      en: {
        subject: "Explore Bellix Gemini & Veo video cleanup",
        preheader: "Clean the visible Gemini or Veo mark from your own videos.",
        heading: "Gemini & Veo Video Watermark Remover",
        body: "Bellix cleans supported visible Gemini and Veo watermark overlays in videos you own or are authorised to edit. Upload an MP4, MOV, WebM or MKV file up to 500 MB, compare the result side by side and download the cleaned MP4.",
        cta: "Try Bellix Video Remover",
        url: VIDEO_URL,
        short: "Clean the visible Gemini or Veo mark from your own videos on Bellix.",
      },
      es: {
        subject: "Descubre la limpieza de vídeos de Gemini y Veo en Bellix",
        preheader: "Limpia la marca visible de Gemini o Veo de tus propios vídeos.",
        heading: "Eliminador de marca de agua de vídeos de Gemini y Veo",
        body: "Bellix limpia las marcas de agua visibles compatibles de Gemini y Veo en vídeos que te pertenecen o que tienes permiso para editar. Sube un archivo MP4, MOV, WebM o MKV de hasta 500 MB, compara el resultado y descarga el MP4 limpio.",
        cta: "Probar el eliminador de vídeos",
        url: VIDEO_URL,
        short: "Limpia la marca visible de Gemini o Veo de tus propios vídeos en Bellix.",
      },
      fr: {
        subject: "Découvrez le nettoyage vidéo Gemini et Veo de Bellix",
        preheader: "Nettoyez la marque visible Gemini ou Veo de vos propres vidéos.",
        heading: "Suppression du filigrane vidéo Gemini et Veo",
        body: "Bellix nettoie les filigranes visibles pris en charge de Gemini et Veo dans les vidéos qui vous appartiennent ou que vous êtes autorisé à modifier. Importez un fichier MP4, MOV, WebM ou MKV jusqu'à 500 Mo, comparez le résultat et téléchargez le MP4 nettoyé.",
        cta: "Essayer l'outil vidéo",
        url: VIDEO_URL,
        short: "Nettoyez la marque visible Gemini ou Veo de vos propres vidéos sur Bellix.",
      },
      de: {
        subject: "Gemini- und Veo-Videos mit Bellix bereinigen",
        preheader: "Entfernen Sie die sichtbare Gemini- oder Veo-Markierung aus eigenen Videos.",
        heading: "Gemini- und Veo-Wasserzeichen aus Videos entfernen",
        body: "Bellix entfernt unterstützte sichtbare Gemini- und Veo-Wasserzeichen aus Videos, die Ihnen gehören oder die Sie bearbeiten dürfen. Laden Sie eine MP4-, MOV-, WebM- oder MKV-Datei bis 500 MB hoch, vergleichen Sie das Ergebnis und laden Sie das bereinigte MP4 herunter.",
        cta: "Video-Tool ausprobieren",
        url: VIDEO_URL,
        short:
          "Entfernen Sie die sichtbare Gemini- oder Veo-Markierung aus eigenen Videos bei Bellix.",
      },
      pt: {
        subject: "Conheça a limpeza de vídeos Gemini e Veo do Bellix",
        preheader: "Limpe a marca visível do Gemini ou Veo dos seus próprios vídeos.",
        heading: "Removedor de marca d'água de vídeos Gemini e Veo",
        body: "O Bellix limpa marcas d'água visíveis compatíveis do Gemini e do Veo em vídeos que são seus ou que você tem autorização para editar. Envie um arquivo MP4, MOV, WebM ou MKV de até 500 MB, compare o resultado e baixe o MP4 limpo.",
        cta: "Experimentar o removedor de vídeos",
        url: VIDEO_URL,
        short: "Limpe a marca visível do Gemini ou Veo dos seus próprios vídeos no Bellix.",
      },
      ar: {
        subject: "اكتشف أداة Bellix لتنظيف فيديوهات Gemini وVeo",
        preheader: "أزل علامة Gemini أو Veo المرئية من فيديوهاتك.",
        heading: "أداة إزالة العلامة المائية من فيديوهات Gemini وVeo",
        body: "تزيل Bellix العلامات المائية المرئية المدعومة من Gemini وVeo في الفيديوهات التي تملكها أو المصرّح لك بتعديلها. ارفع ملف MP4 أو MOV أو WebM أو MKV حتى 500 ميغابايت، وقارن النتيجة، ثم نزّل ملف MP4 النظيف.",
        cta: "جرّب أداة الفيديو من Bellix",
        url: VIDEO_URL,
        short: "أزل علامة Gemini أو Veo المرئية من فيديوهاتك على Bellix.",
      },
      ja: {
        subject: "Bellix の Gemini・Veo 動画クリーンアップ",
        preheader: "ご自身の動画から Gemini や Veo の表示マークを除去できます。",
        heading: "Gemini・Veo 動画ウォーターマーク除去",
        body: "Bellix は、ご自身が所有する、または編集を許可された動画に含まれる、対応済みの Gemini・Veo の表示ウォーターマークを除去します。500 MB までの MP4・MOV・WebM・MKV をアップロードし、結果を並べて確認してから MP4 をダウンロードできます。",
        cta: "動画ツールを試す",
        url: VIDEO_URL,
        short: "ご自身の動画から Gemini・Veo の表示マークを除去（Bellix）。",
      },
      ko: {
        subject: "Bellix Gemini·Veo 동영상 정리 기능을 만나보세요",
        preheader: "내 동영상에서 보이는 Gemini 또는 Veo 표시를 제거하세요.",
        heading: "Gemini·Veo 동영상 워터마크 제거",
        body: "Bellix는 본인 소유이거나 편집 권한이 있는 동영상에서 지원되는 Gemini·Veo의 보이는 워터마크를 제거합니다. 최대 500MB의 MP4, MOV, WebM, MKV 파일을 업로드하고 결과를 비교한 뒤 정리된 MP4를 다운로드하세요.",
        cta: "동영상 도구 사용해 보기",
        url: VIDEO_URL,
        short: "내 동영상에서 보이는 Gemini·Veo 표시를 제거하세요 (Bellix).",
      },
    },
  },
  tutorial: {
    label: "Educational tutorial",
    product: "general",
    content: {
      en: {
        subject: "How to check a Gemini image before you clean it",
        heading: "A two-minute guide to a clean result",
        body: "Start from the original file Gemini gave you, not a screenshot or a re-compressed copy. Check the corner in the preview, compare before and after, and keep the original. Bellix cleans only the visible mark; invisible provenance signals such as SynthID are not affected.",
        cta: "Read the guide",
        url: `${SITE_URL}/guides/remove-gemini-watermark-from-image?utm_source=bellix&utm_medium=marketing&utm_campaign=tutorial`,
        short: "Two-minute guide: get a clean result from your Gemini images.",
      },
    },
  },
  product_update: {
    label: "Product update",
    product: "general",
    content: {
      en: {
        subject: "What's new in Bellix",
        heading: "What's new in Bellix",
        body: "Write the update here. Describe only changes that are live on www.bellix.us.",
        cta: "Open Bellix",
        url: `${SITE_URL}/?utm_source=bellix&utm_medium=marketing&utm_campaign=update`,
        short: "New in Bellix: see what changed.",
      },
    },
  },
  newsletter: {
    label: "Weekly newsletter",
    product: "general",
    content: {
      en: {
        subject: "This week at Bellix",
        heading: "This week at Bellix",
        body: "Write this week's newsletter here: one tip, one tool and one guide.",
        cta: "Visit Bellix",
        url: `${SITE_URL}/?utm_source=bellix&utm_medium=marketing&utm_campaign=newsletter`,
        short: "This week at Bellix: one tip, one tool, one guide.",
      },
    },
  },
};

const FOOTER: Record<Language, { why: string; unsubscribe: string; limits: string }> = {
  en: {
    why: "You are receiving this because you subscribed to Bellix updates at bellix.us.",
    unsubscribe: "Unsubscribe",
    limits: "Bellix cleans visible marks only. Use it on files you own or may edit.",
  },
  es: {
    why: "Recibes este correo porque te suscribiste a las novedades de Bellix en bellix.us.",
    unsubscribe: "Cancelar suscripción",
    limits: "Bellix solo limpia marcas visibles. Úsalo en archivos propios o que puedas editar.",
  },
  fr: {
    why: "Vous recevez cet e-mail car vous vous êtes abonné aux nouvelles de Bellix sur bellix.us.",
    unsubscribe: "Se désabonner",
    limits:
      "Bellix ne nettoie que les marques visibles. À utiliser sur vos fichiers ou ceux que vous pouvez modifier.",
  },
  de: {
    why: "Sie erhalten diese E-Mail, weil Sie Bellix-Neuigkeiten auf bellix.us abonniert haben.",
    unsubscribe: "Abmelden",
    limits: "Bellix entfernt nur sichtbare Markierungen. Nur für eigene oder freigegebene Dateien.",
  },
  pt: {
    why: "Você recebe este e-mail porque se inscreveu nas novidades do Bellix em bellix.us.",
    unsubscribe: "Cancelar inscrição",
    limits: "O Bellix limpa apenas marcas visíveis. Use em arquivos seus ou que você pode editar.",
  },
  ar: {
    why: "تتلقى هذه الرسالة لأنك اشتركت في تحديثات Bellix على bellix.us.",
    unsubscribe: "إلغاء الاشتراك",
    limits: "تزيل Bellix العلامات المرئية فقط. استخدمها على ملفات تملكها أو مسموح لك بتعديلها.",
  },
  ja: {
    why: "このメールは、bellix.us で Bellix の最新情報に登録された方にお送りしています。",
    unsubscribe: "配信停止",
    limits:
      "Bellix が除去するのは表示マークのみです。ご自身のファイル、または編集を許可されたファイルにご利用ください。",
  },
  ko: {
    why: "bellix.us에서 Bellix 소식을 구독하셨기 때문에 이 메일을 받으셨습니다.",
    unsubscribe: "구독 취소",
    limits:
      "Bellix는 보이는 표시만 제거합니다. 본인 소유이거나 편집 권한이 있는 파일에 사용하세요.",
  },
};

const CONFIRM: Record<
  Language,
  { subject: string; heading: string; body: string; cta: string; ignore: string }
> = {
  en: {
    subject: "Confirm your Bellix subscription",
    heading: "One click to confirm",
    body: "Please confirm that you want Bellix product news and tutorials by email, at most one promotional email a week.",
    cta: "Confirm subscription",
    ignore: "If you did not sign up, ignore this email and you will not hear from us.",
  },
  es: {
    subject: "Confirma tu suscripción a Bellix",
    heading: "Confirma con un clic",
    body: "Confirma que quieres recibir novedades y tutoriales de Bellix por correo, como máximo un correo promocional por semana.",
    cta: "Confirmar suscripción",
    ignore: "Si no te suscribiste, ignora este correo y no volverás a saber de nosotros.",
  },
  fr: {
    subject: "Confirmez votre abonnement à Bellix",
    heading: "Un clic pour confirmer",
    body: "Confirmez que vous souhaitez recevoir les nouveautés et tutoriels de Bellix par e-mail, au maximum un e-mail promotionnel par semaine.",
    cta: "Confirmer l'abonnement",
    ignore: "Si vous ne vous êtes pas inscrit, ignorez cet e-mail : vous ne recevrez rien d'autre.",
  },
  de: {
    subject: "Bestätigen Sie Ihr Bellix-Abonnement",
    heading: "Mit einem Klick bestätigen",
    body: "Bitte bestätigen Sie, dass Sie Bellix-Neuigkeiten und Anleitungen per E-Mail erhalten möchten – höchstens eine Werbe-E-Mail pro Woche.",
    cta: "Abonnement bestätigen",
    ignore:
      "Wenn Sie sich nicht angemeldet haben, ignorieren Sie diese E-Mail. Sie hören dann nichts mehr von uns.",
  },
  pt: {
    subject: "Confirme sua inscrição no Bellix",
    heading: "Confirme com um clique",
    body: "Confirme que deseja receber novidades e tutoriais do Bellix por e-mail, no máximo um e-mail promocional por semana.",
    cta: "Confirmar inscrição",
    ignore: "Se você não se inscreveu, ignore este e-mail e não receberá mais mensagens.",
  },
  ar: {
    subject: "أكّد اشتراكك في Bellix",
    heading: "نقرة واحدة للتأكيد",
    body: "يرجى تأكيد رغبتك في تلقي أخبار Bellix ودروسه عبر البريد الإلكتروني، بحد أقصى رسالة ترويجية واحدة أسبوعيًا.",
    cta: "تأكيد الاشتراك",
    ignore: "إذا لم تشترك، تجاهل هذه الرسالة ولن نراسلك مجددًا.",
  },
  ja: {
    subject: "Bellix の配信登録を確認してください",
    heading: "ワンクリックで登録完了",
    body: "Bellix の製品情報やチュートリアルをメールで受け取るには、登録を確認してください。プロモーションメールは週に最大 1 通です。",
    cta: "登録を確認する",
    ignore: "お心当たりがない場合は、このメールを無視してください。今後メールは届きません。",
  },
  ko: {
    subject: "Bellix 구독을 확인해 주세요",
    heading: "클릭 한 번으로 확인",
    body: "Bellix 제품 소식과 튜토리얼을 이메일로 받으시려면 구독을 확인해 주세요. 홍보 메일은 주 1회를 넘지 않습니다.",
    cta: "구독 확인",
    ignore: "가입하지 않으셨다면 이 메일을 무시하세요. 더 이상 메일이 발송되지 않습니다.",
  },
};

export const WELCOME: LocalizedContent = {
  en: {
    subject: "Welcome to Bellix",
    heading: "You're subscribed",
    body: "Thanks for confirming. Bellix has two free tools: the Gemini Image Watermark Remover and the Gemini & Veo Video Watermark Remover. Both clean visible marks from files you own or may edit. You will get at most one promotional email a week.",
    cta: "Open the image tool",
    url: IMAGE_URL,
    short: "Welcome to Bellix.",
  },
};

export function pick(content: LocalizedContent, language: Language): MessageContent {
  return content[language] ?? content.en;
}

const esc = (value: string) => value.replace(/[&<>"']/gu, (c) => `&#${c.charCodeAt(0)};`);

export function renderEmail(opts: {
  language: Language;
  heading: string;
  body: string;
  cta: string;
  url: string;
  preheader?: string;
  footerLines: string[];
  unsubscribeUrl?: string;
}) {
  const f = FOOTER[opts.language] ?? FOOTER.en;
  const dir = opts.language === "ar" ? "rtl" : "ltr";
  const html = `<!doctype html><html lang="${opts.language}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(opts.heading)}</title></head>
<body style="margin:0;background:#f7f5ee;font-family:Arial,Helvetica,sans-serif;color:#111411">
${opts.preheader ? `<div style="display:none;max-height:0;overflow:hidden">${esc(opts.preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid #111411;border-radius:12px">
<tr><td style="padding:28px 28px 8px;font-size:13px;font-weight:bold;letter-spacing:2px">BELLIX</td></tr>
<tr><td style="padding:0 28px;font-size:24px;font-weight:bold;line-height:1.25">${esc(opts.heading)}</td></tr>
<tr><td style="padding:16px 28px;font-size:16px;line-height:1.6">${esc(opts.body)}</td></tr>
<tr><td style="padding:8px 28px 28px"><a href="${esc(opts.url)}" style="display:inline-block;background:#d0f471;color:#111411;border:2px solid #111411;border-radius:8px;padding:12px 20px;font-weight:bold;text-decoration:none">${esc(opts.cta)}</a></td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="padding:16px 8px;font-size:12px;line-height:1.5;color:#596158">
${opts.footerLines.map((line) => `${esc(line)}<br>`).join("")}
${opts.unsubscribeUrl ? `<a href="${esc(opts.unsubscribeUrl)}" style="color:#596158">${esc(f.unsubscribe)}</a>` : ""}
</td></tr></table></td></tr></table></body></html>`;
  const text = [
    opts.heading,
    "",
    opts.body,
    "",
    `${opts.cta}: ${opts.url}`,
    "",
    ...opts.footerLines,
    opts.unsubscribeUrl ? `${f.unsubscribe}: ${opts.unsubscribeUrl}` : "",
  ]
    .filter((line) => line !== undefined)
    .join("\n");
  return { html, text };
}

export function campaignFooter(language: Language, postalAddress: string) {
  const f = FOOTER[language] ?? FOOTER.en;
  return [f.why, f.limits, `Bellix · ${postalAddress}`];
}

export function confirmationEmail(language: Language, confirmUrl: string, postalAddress: string) {
  const c = CONFIRM[language] ?? CONFIRM.en;
  const { html, text } = renderEmail({
    language,
    heading: c.heading,
    body: c.body,
    cta: c.cta,
    url: confirmUrl,
    footerLines: [c.ignore, `Bellix · ${postalAddress}`],
  });
  return { subject: c.subject, html, text };
}
