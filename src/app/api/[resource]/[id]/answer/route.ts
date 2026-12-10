import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { err, resolve } from "@/server/api";

type P = { params: Promise<{ resource: string; id: string }> };

/** 질문 게시판 답변: 관리자만 */
export async function POST(req: NextRequest, { params }: P) {
  const { resource, id } = await params;
  const r = resolve(req, resource);
  if (r instanceof NextResponse) return r;
  if (resource !== "boardPost" || r.screen.detailExtra !== "answer") return err("답변을 달 수 없는 게시판입니다.", 405);
  if (r.ctx.role !== "ADMIN") return err("답변은 관리자만 작성할 수 있습니다.", 403);
  const { answer } = (await req.json()) as { answer?: string };
  if (!answer?.trim()) return err("답변 내용을 입력하세요.");
  const post = await db.boardPost.findFirst({ where: { id: Number(id), boardCode: r.ctx.params.boardCode } });
  if (!post) return err("글을 찾을 수 없습니다.", 404);
  const updated = await db.boardPost.update({ where: { id: post.id }, data: { answer: answer.trim(), answeredAt: fmtDateTime(new Date()), answeredBy: r.ctx.userName } });
  return NextResponse.json(updated);
}
