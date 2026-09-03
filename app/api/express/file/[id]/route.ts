import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import {
  saveApplicantDetails,
  finalizeExpressFiling,
  ExpressNotFoundError,
  ExpressLockedError,
  ExpressInvalidAuthorityError,
} from "@/lib/services/expressService";

/**
 * PATCH — save applicant name/address/BPL/attachment names onto the
 * draft. Called from the Express "file" step. Requires a session; the
 * page itself already redirects to /login server-side before this
 * component ever mounts, but the real enforcement is here, not there.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to continue filing." }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();

  try {
    const draft = await saveApplicantDetails({
      id,
      applicantName: String(body.applicantName ?? ""),
      applicantAddress: String(body.applicantAddress ?? ""),
      isBpl: Boolean(body.isBpl),
      fileNames: Array.isArray(body.fileNames) ? body.fileNames.map(String) : [],
    });
    return NextResponse.json({ draft });
  } catch (error) {
    if (error instanceof ExpressNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    if (error instanceof ExpressLockedError) return NextResponse.json({ error: error.message }, { status: 409 });
    throw error;
  }
}

/**
 * POST — finalize. Writes the real `submissions` row (see
 * finalizeExpressFiling) and marks the draft submitted. Called from
 * the confirmation page, whether or not payment was shown — BPL skips
 * straight here, non-BPL arrives after the payment page's simulated
 * "Make Payment". Idempotent: a reload just returns the same
 * registration number.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in to continue filing." }, { status: 401 });
  }

  const { id } = await params;

  try {
    const result = await finalizeExpressFiling({ id, citizenId: session.citizenId });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ExpressNotFoundError) return NextResponse.json({ error: error.message }, { status: 404 });
    if (error instanceof ExpressLockedError) return NextResponse.json({ error: error.message }, { status: 409 });
    if (error instanceof ExpressInvalidAuthorityError) return NextResponse.json({ error: error.message }, { status: 400 });
    throw error;
  }
}