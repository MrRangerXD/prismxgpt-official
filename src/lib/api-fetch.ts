import { supabase } from "@/integrations/supabase/client";

/** Adds the signed-in user's bearer token to protected app API requests. */
export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  const accessToken = data.session?.access_token;
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(input, { ...init, headers });
}