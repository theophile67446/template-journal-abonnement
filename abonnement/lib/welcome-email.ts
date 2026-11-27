export async function sendWelcomeEmailRequest(payload: {
    to: string;
    subscriberName: string;
    loginUrl?: string;
    defaultPassword?: string;
    subscription?: {
        offerName: string;
        duration: string;
        price: number;
        startDate: string;
        endDate: string;
    };
}) {
    const response = await fetch("/api/strapi/api/email/welcome", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    let responseBody: any = null;
    try {
        responseBody = await response.json();
    } catch {
        responseBody = null;
    }

    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur d'envoi de l'email (${response.status}).`
        );
    }

    return responseBody;
}

export async function sendSubscriberNotificationRequest(payload: {
    to: string;
    subscriberName: string;
    templateKey?: string;
    subject?: string;
    body?: string;
    context?: Record<string, string>;
}) {
    const response = await fetch("/api/strapi/api/email/subscriber-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    let responseBody: any = null;
    try {
        responseBody = await response.json();
    } catch {
        responseBody = null;
    }

    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur d'envoi de l'email (${response.status}).`
        );
    }

    return responseBody;
}

export async function sendPasswordResetRequest(email: string) {
    const response = await fetch("/api/strapi/api/email/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
    });

    let responseBody: any = null;
    try {
        responseBody = await response.json();
    } catch {
        responseBody = null;
    }

    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur lors de la demande de reinitialisation (${response.status}).`
        );
    }

    return responseBody;
}

export async function resetPasswordRequest(payload: {
    email: string;
    token: string;
    newPassword: string;
    defaultPassword?: string;
}) {
    const endpoint = payload.defaultPassword
        ? "/api/strapi/api/email/reset-password"
        : "/api/strapi/api/password-resets/complete-email";
    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    let responseBody: any = null;
    try {
        responseBody = await response.json();
    } catch {
        responseBody = null;
    }

    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur lors de la reinitialisation (${response.status}).`
        );
    }

    return responseBody;
}

export async function verifyDefaultPasswordRequest(payload: {
    email: string;
    token: string;
    defaultPassword: string;
}) {
    const response = await fetch("/api/strapi/api/subscribers/verify-default-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    let responseBody: any = null;
    try {
        responseBody = await response.json();
    } catch {
        responseBody = null;
    }

    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur lors de la vérification (${response.status}).`
        );
    }

    return responseBody;
}

export async function resetSubscriberDefaultPasswordRequest(payload: {
    subscriberId: string;
    defaultPassword: string;
}) {
    const response = await fetch(`/api/strapi/api/password-resets/subscribers/${encodeURIComponent(payload.subscriberId)}/code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
    });

    let responseBody: any = null;
    try {
        responseBody = await response.json();
    } catch {
        responseBody = null;
    }

    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur lors de la réinitialisation (${response.status}).`
        );
    }

    return responseBody;
}

export async function sendAdminPasswordResetLinkRequest(subscriberId: string) {
    const response = await fetch(`/api/strapi/api/password-resets/subscribers/${encodeURIComponent(subscriberId)}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
    });

    const responseBody = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur lors de l'envoi du lien (${response.status}).`
        );
    }
    return responseBody;
}

export async function changeForcedPasswordRequest(payload: {
    currentPassword?: string;
    newPassword: string;
}) {
    const response = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });

    const responseBody = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(
            responseBody?.error ||
            responseBody?.message ||
            `Erreur lors du changement de mot de passe (${response.status}).`
        );
    }
    return responseBody;
}