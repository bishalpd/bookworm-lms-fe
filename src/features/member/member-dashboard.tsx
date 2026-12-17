"use client";
import Link from "next/link";
import { ReadFilled, RollbackOutlined } from "@ant-design/icons";
import { BrandLogo } from "@/components/shared/brand-logo";
import { BorrowReturnPie } from "@/features/dashboard/dashboard";
import { ErrorState, LoadingState } from "@/components/shared/ui";
import { getErrorMessage } from "@/lib/http/http-error";
import { useQueryScope } from "@/providers/QueryProvider";
import { useMemberDashboard } from "./dashboard/use-member-dashboard";
import { useMemberLibrary } from "./hooks/useMemberLibrary";
export function MemberNavigationCard({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link className="member-navigation-card" href={href}>
      <span className="member-card-icon">{icon}</span>
      <strong>{children}</strong>
    </Link>
  );
}
export function MemberDashboard() {
  const scope = useQueryScope();
  return scope.source === "live" ? (
    <LiveMemberDashboard key={scope.userId} />
  ) : (
    <MockMemberDashboard />
  );
}
function LiveMemberDashboard() {
  const query = useMemberDashboard();
  if (query.isPending) return <LoadingState />;
  if (query.isError)
    return (
      <ErrorState
        message={getErrorMessage(query.error)}
        retry={() => void query.refetch()}
      />
    );
  return (
    <MemberDashboardContent
      borrowed={query.data.currently_borrowed_books}
      returned={query.data.total_returned_books}
      live
    />
  );
}
function MockMemberDashboard() {
  const query = useMemberLibrary();
  if (query.isPending) return <LoadingState />;
  if (query.isError)
    return (
      <ErrorState
        message={getErrorMessage(query.error)}
        retry={() => void query.refetch()}
      />
    );
  const loans = query.data.loans;
  const count = (status: "borrowed" | "returned") =>
    loans
      .filter((loan) => loan.status === status)
      .reduce((sum, loan) => sum + loan.books.length, 0);
  return (
    <MemberDashboardContent
      borrowed={count("borrowed")}
      returned={count("returned")}
    />
  );
}
function MemberDashboardContent({
  borrowed,
  returned,
  live = false,
}: {
  borrowed: number;
  returned: number;
  live?: boolean;
}) {
  return (
    <section className="member-dashboard">
      <h1 className="sr-only">Member Dashboard</h1>
      <div className="member-dashboard-left">
        <div className="member-navigation-cards">
          <MemberNavigationCard
            href="/member/catalog?tab=borrowed"
            icon={<ReadFilled />}
          >
            Your Borrowed
            <br />
            Book List
          </MemberNavigationCard>
          <MemberNavigationCard
            href="/member/catalog?tab=returned"
            icon={<RollbackOutlined />}
          >
            Your Returned
            <br />
            Book List
          </MemberNavigationCard>
        </div>
        <div className="member-dashboard-brand">
          <BrandLogo />
        </div>
        <blockquote className="member-quote">
          <p>
            “Embarking on the journey of reading fosters personal growth,
            nurturing a path towards excellence and the refinement of
            character.”
          </p>
          <cite>~ BookWorm Team</cite>
        </blockquote>
      </div>
      {live && borrowed + returned === 0 && (
        <p className="sr-only" role="status">
          No borrowing activity yet.
        </p>
      )}
      <BorrowReturnPie
        borrowed={borrowed}
        returned={returned}
        borrowedLabel={live ? "Currently Borrowed Books" : undefined}
        showValues={live}
      />
    </section>
  );
}
