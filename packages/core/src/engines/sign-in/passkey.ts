export type PasskeyProblem = "canceled" | "unsupported" | "failed";

export interface PasskeyRequest {
  mediation?: CredentialMediationRequirement;
  signal?: AbortSignal;
}

const bytesOf = (text: string) =>
  Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (letter) =>
    letter.charCodeAt(0),
  );

const textOf = (buffer: ArrayBuffer) =>
  btoa(Array.from(new Uint8Array(buffer), (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const parse = (options: PublicKeyCredentialRequestOptionsJSON) => {
  if (typeof PublicKeyCredential.parseRequestOptionsFromJSON === "function")
    return PublicKeyCredential.parseRequestOptionsFromJSON(options);
  const { challenge, allowCredentials = [], extensions, ...rest } = options;
  return {
    ...rest,
    challenge: bytesOf(challenge),
    allowCredentials: allowCredentials.map(({ id, ...described }) => ({
      ...described,
      id: bytesOf(id),
    })),
    ...(extensions?.appid && { extensions: { appid: extensions.appid } }),
  } as PublicKeyCredentialRequestOptions;
};

const describe = (credential: PublicKeyCredential): AuthenticationResponseJSON => {
  try {
    return credential.toJSON() as AuthenticationResponseJSON;
  } catch {
    const response = credential.response as AuthenticatorAssertionResponse;
    const { appid } = credential.getClientExtensionResults();
    return {
      id: credential.id,
      rawId: textOf(credential.rawId),
      type: credential.type,
      ...(credential.authenticatorAttachment && {
        authenticatorAttachment: credential.authenticatorAttachment,
      }),
      clientExtensionResults: appid === undefined ? {} : { appid },
      response: {
        authenticatorData: textOf(response.authenticatorData),
        clientDataJSON: textOf(response.clientDataJSON),
        signature: textOf(response.signature),
        ...(response.userHandle && { userHandle: textOf(response.userHandle) }),
      },
    };
  }
};

export const canUsePasskeys = () =>
  typeof PublicKeyCredential === "function" && typeof navigator.credentials?.get === "function";

export const canAutofillPasskeys = async () =>
  canUsePasskeys() &&
  typeof PublicKeyCredential.isConditionalMediationAvailable === "function" &&
  (await PublicKeyCredential.isConditionalMediationAvailable());

export const getPasskey = async (
  options: PublicKeyCredentialRequestOptionsJSON,
  request: PasskeyRequest = {},
): Promise<AuthenticationResponseJSON> => {
  if (!canUsePasskeys()) throw new DOMException("No passkeys here.", "NotSupportedError");
  const credential = await navigator.credentials.get({ ...request, publicKey: parse(options) });
  if (!credential) throw new DOMException("No passkey was used.", "NotAllowedError");
  return describe(credential as PublicKeyCredential);
};

export const passkeyProblem = (error: unknown): PasskeyProblem => {
  const name = error instanceof Error || error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "AbortError") return "canceled";
  return name === "NotSupportedError" ? "unsupported" : "failed";
};
