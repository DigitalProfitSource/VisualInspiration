/** HTTP success acknowledges a request, never recipient email delivery. */
export async function readSubmissionResponse(response: Response): Promise<{leadId: string | null; success: true}> {
  if (!response.ok) throw new Error("Assessment request was not accepted");
  const data = await response.json();
  if (data?.success !== true || (data.leadId !== null && typeof data.leadId !== "string")) {
    throw new Error("Assessment request could not be confirmed");
  }
  return data;
}
