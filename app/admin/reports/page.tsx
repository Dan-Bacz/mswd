import { ReportBuilder } from "@/components/reports/report-builder";
import { requireAdmin } from "@/lib/auth/permissions";
import { getReportData, getReportDateRange } from "@/lib/reporting";

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const dateRange = getReportDateRange(
    typeof params?.startDate === "string" ? params.startDate : undefined,
    typeof params?.endDate === "string" ? params.endDate : undefined,
  );
  const data = await getReportData(dateRange);
  return (
    <ReportBuilder
      dateRange={dateRange}
      beneficiaries={data.beneficiaries}
      assistance={data.assistance}
      assistanceTypes={data.assistanceTypes}
      initialFilters={params}
      generatedAt={new Intl.DateTimeFormat("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Manila",
      }).format(new Date())}
    />
  );
}
