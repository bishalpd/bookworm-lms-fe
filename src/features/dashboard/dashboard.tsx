"use client";
import {
  BankFilled,
  ReadFilled,
  UserOutlined,
  SafetyCertificateFilled,
  SyncOutlined,
} from "@ant-design/icons";
import { BrandLogo } from "@/components/shared/brand-logo";
import { useUsers } from "@/features/users/hooks/useUsers";
export function StatCard({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) {
  return (
    <section className="stat-card">
      <span className="stat-icon">{icon}</span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </section>
  );
}
export function BorrowReturnPie({
  borrowed,
  returned,
  borrowedLabel = "Total Borrowed Books",
  showValues = false,
}: {
  borrowed: number;
  returned: number;
  borrowedLabel?: string;
  showValues?: boolean;
}) {
  const total = borrowed + returned;
  const fraction = total ? returned / total : 0;
  const angle = fraction * Math.PI * 2;
  const x = 50 + 50 * Math.sin(angle);
  const y = 50 - 50 * Math.cos(angle);
  return (
    <div className="pie-column">
      <svg
        viewBox="0 0 100 100"
        className="pie"
        role="img"
        aria-label={`${borrowed} borrowed books, ${returned} returned books`}
      >
        <circle cx="50" cy="50" r="50" fill={total ? "#3c3c3c" : "#d4d4d4"} />
        {fraction > 0 && fraction < 1 && (
          <path
            d={`M50 50 L50 0 A50 50 0 ${fraction > 0.5 ? 1 : 0} 1 ${x} ${y} Z`}
            fill="#17191a"
          />
        )}
        {fraction === 1 && <circle cx="50" cy="50" r="50" fill="#17191a" />}
      </svg>
      <div className="pie-legend">
        <BrandLogo markOnly />
        <div>
          <p>
            <i className="borrowed-dot" />
            {borrowedLabel}
            {showValues && `: ${borrowed}`}
          </p>
          <p>
            <i className="returned-dot" />
            Total Returned Books{showValues && `: ${returned}`}
          </p>
        </div>
      </div>
    </div>
  );
}
export function DashboardListCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="dashboard-list">
      <h2>{title}</h2>
      <div className="dashboard-rows">{children}</div>
    </section>
  );
}
function ListRow({
  icon,
  name,
  detail,
  active = false,
}: {
  icon: React.ReactNode;
  name: string;
  detail: string;
  active?: boolean;
}) {
  return (
    <div className={`dashboard-row ${active ? "admin-row" : ""}`}>
      <span className="list-icon">{icon}</span>
      <div className="list-copy">
        <strong>{name}</strong>
        <small>{detail}</small>
        {active && <span className="active-state">● Active</span>}
      </div>
      <span
        className="trailing-icon"
        title="Detail navigation planned for a later phase"
      >
        <SyncOutlined />
      </span>
    </div>
  );
}
export function Dashboard() {
  const users = useUsers();
  return (
    <div className="dashboard-grid">
      <h1 className="sr-only">Admin Dashboard</h1>
      <BorrowReturnPie borrowed={625} returned={375} />
      <div className="dashboard-middle">
        <div className="stat-stack">
          <StatCard
            icon={<UserOutlined />}
            value={String(users.data?.length ?? 0).padStart(4, "0")}
            label="Total User Base"
          />
          <StatCard
            icon={<ReadFilled />}
            value="01500"
            label="Total Book Count"
          />
          <StatCard icon={<BankFilled />} value="0010" label="Branch Count" />
        </div>
        <DashboardListCard title="BookWorm Admins">
          {["Alex Morgan", "Sam Carter", "Lee Parker", "Chris Reed"].map(
            (name, i) => (
              <ListRow
                key={name}
                icon={<SafetyCertificateFilled />}
                name={name}
                detail={`Admin ID : ${i + 1}`}
                active
              />
            ),
          )}
        </DashboardListCard>
      </div>
      <div className="dashboard-right">
        <DashboardListCard title="Overdue Borrowers">
          {[
            "Jamie Parker",
            "Taylor Reed",
            "Jordan Ellis",
            "Casey Brooks",
            "Riley Hayes",
          ].map((name, i) => (
            <ListRow
              key={name}
              icon={<UserOutlined />}
              name={name}
              detail={`Borrowed ID : ${i + 10}`}
            />
          ))}
        </DashboardListCard>
        <DashboardListCard title="Branch Network">
          {["Central", "Riverside", "North", "West", "South", "East"].map(
            (name, i) => (
              <ListRow
                key={name}
                icon={<BankFilled />}
                name={`BookWorm · ${name}`}
                detail={`Branch ID : ${i + 1}`}
              />
            ),
          )}
        </DashboardListCard>
      </div>
    </div>
  );
}
