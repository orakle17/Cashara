import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateTips, type TipState } from "@/domain/tips/engine";
import { isGoalCategory, type GoalCategory } from "@/domain/tips/goals";
import { findFindings, RULES_VERSION, type FindingType } from "@/domain/tips/rules";
import type { Database } from "@/server/supabase/database.types";
import type { Locale } from "@/i18n";
import { createAdminClient } from "@/server/supabase/admin";
import { templatesFor } from "@/domain/tips/templates";
import { getFeatures } from "@/server/features";
import { messagesFor } from "@/server/i18n";
import { loadLatestReport } from "./reports";

type Client = SupabaseClient<Database>;

/** A tip as the screens use it. `id` is the stored tip (needed for "This isn't right"). */
export interface TipView {
  id: string | null;
  key: string;
  findingType: FindingType;
  title: string;
  detail: string;
  state: TipState;
  progressCurrent: number | null;
  progressTarget: number | null;
}

export async function loadActiveGoal(client: Client, userId: string): Promise<GoalCategory | null> {
  const { data } = await client
    .from("goals")
    .select("category")
    .eq("user_id", userId)
    .eq("active", true)
    .maybeSingle();
  return data && isGoalCategory(data.category) ? data.category : null;
}

async function latestReportId(client: Client, userId: string): Promise<string | null> {
  const { data } = await client
    .from("credit_reports")
    .select("id")
    .eq("user_id", userId)
    .order("pulled_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

async function activeSet(client: Client, userId: string) {
  const { data } = await client
    .from("tip_sets")
    .select("id, report_id, goal_id")
    .eq("user_id", userId)
    .eq("active", true)
    .maybeSingle();
  return data;
}

/** The person's current tips, read with their own session. */
export async function loadTips(
  client: Client,
  userId: string,
): Promise<{ reportId: string | null; tips: TipView[] } | null> {
  const set = await activeSet(client, userId);
  if (!set) return null;
  const { data } = await client
    .from("tips")
    .select(
      "id, finding_key, finding_type, title, detail, state, progress_current, progress_target, sort_order",
    )
    .eq("tip_set_id", set.id)
    .order("sort_order");
  return {
    reportId: set.report_id,
    tips: (data ?? []).map((t) => ({
      id: t.id,
      key: t.finding_key,
      findingType: (t.finding_type ?? "no_credit_history") as FindingType,
      title: t.title,
      detail: t.detail,
      state: t.state as TipState,
      progressCurrent: t.progress_current,
      progressTarget: t.progress_target,
    })),
  };
}

/** Whether the saved tips were made from the newest report and the current goal. */
export async function tipsAreCurrent(client: Client, userId: string): Promise<boolean> {
  const [set, reportId, goal] = await Promise.all([
    activeSet(client, userId),
    latestReportId(client, userId),
    client.from("goals").select("id").eq("user_id", userId).eq("active", true).maybeSingle(),
  ]);
  return !!set && set.report_id === reportId && set.goal_id === (goal.data?.id ?? null);
}

/**
 * Rebuilds the person's tips from their newest report and goal, keeping finished ones as
 * done. Run after every report pull and goal change. Server only (needs the admin client).
 */
export async function rebuildTips(admin: Client, userId: string): Promise<void> {
  const [stored, reportId, goalRow, previous, templates, profile] = await Promise.all([
    loadLatestReport(admin, userId),
    latestReportId(admin, userId),
    admin
      .from("goals")
      .select("id, category")
      .eq("user_id", userId)
      .eq("active", true)
      .maybeSingle(),
    loadTips(admin, userId),
    admin.from("tip_templates").select("id, finding_type, version").eq("active", true),
    admin.from("profiles").select("language").eq("user_id", userId).maybeSingle(),
  ]);
  // Tips are written in the person's language (Pidgin only while it's switched on).
  const locale: Locale =
    profile.data?.language === "pcm" && (await getFeatures()).pidgin ? "pcm" : "en";
  const words = messagesFor(locale);
  if (!stored || !reportId) return;
  const goal = goalRow.data && isGoalCategory(goalRow.data.category) ? goalRow.data.category : null;
  const report = stored.status === "found" ? stored.report : null;
  const drafts = generateTips(
    findFindings({ report, goal }, words.report, words.goals),
    (previous?.tips ?? []).map((t) => ({
      key: t.key,
      findingType: t.findingType,
      templateVersion: 1,
      title: t.title,
      detail: t.detail,
    })),
    templatesFor(locale),
  );
  const templateId = new Map(
    (templates.data ?? []).map((t) => [`${t.finding_type}:${t.version}`, t.id]),
  );

  const { error: offError } = await admin
    .from("tip_sets")
    .update({ active: false })
    .eq("user_id", userId)
    .eq("active", true);
  if (offError) throw new Error("Couldn't update tips");
  const { data: set, error: setError } = await admin
    .from("tip_sets")
    .insert({
      user_id: userId,
      report_id: reportId,
      goal_id: goalRow.data?.id ?? null,
      rules_version: RULES_VERSION,
    })
    .select("id")
    .single();
  if (setError || !set) throw new Error("Couldn't save tips");
  if (!drafts.length) return;
  const { error } = await admin.from("tips").insert(
    drafts.map((d, i) => ({
      user_id: userId,
      tip_set_id: set.id,
      template_id: templateId.get(`${d.findingType}:${d.templateVersion}`) ?? null,
      sort_order: i,
      title: d.title,
      detail: d.detail,
      state: d.state,
      progress_current: d.progressCurrent,
      progress_target: d.progressTarget,
      finding_key: d.key,
      finding_type: d.findingType,
    })),
  );
  if (error) throw new Error("Couldn't save tips");
}

/** Writes the person's tips again in the language they just chose (from their profile). */
export async function refreshTipsForLanguage(userId: string, _language: Locale): Promise<void> {
  await rebuildTips(createAdminClient(), userId);
}

/** Tips for an example person, made on the fly from the sample report (nothing stored). */
export function exampleTips(
  report: Parameters<typeof findFindings>[0]["report"],
  goal: GoalCategory | null,
  locale: Locale = "en",
): TipView[] {
  const words = messagesFor(locale);
  return generateTips(
    findFindings({ report, goal }, words.report, words.goals),
    [],
    templatesFor(locale),
  ).map((t) => ({ ...t, id: null }));
}
