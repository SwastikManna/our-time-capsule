import NotificationsPanel from "@/components/NotificationsPanel";

export default function NotificationsPage() {
  return (
    <div className="app-account-shell h-[calc(100svh-3.5rem)] overflow-hidden px-4 py-4 page-theme-bg">
      <div className="container mx-auto max-w-5xl h-full">
        <section className="account-card rounded-3xl p-5 h-full flex flex-col overflow-hidden">
          <h1 className="font-display text-3xl">Notifications</h1>
          <p className="account-muted mt-1 text-sm">
            What’s new across your capsules, and how you want to hear about it.
          </p>
          <div className="mt-3 flex-1 min-h-0 overflow-hidden">
            <NotificationsPanel />
          </div>
        </section>
      </div>
    </div>
  );
}
