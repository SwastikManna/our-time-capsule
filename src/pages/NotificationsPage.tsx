import NotificationsPanel from "@/components/NotificationsPanel";

export default function NotificationsPage() {
  return (
    <div className="app-account-shell min-h-[calc(100vh-3.5rem)] px-4 py-10 page-theme-bg">
      <div className="container mx-auto max-w-5xl">
        <section className="account-card rounded-3xl p-6">
          <h1 className="font-display text-4xl">Notifications</h1>
          <p className="account-muted mt-2">
            What’s new across your capsules, and how you want to hear about it.
          </p>
          <div className="mt-6">
            <NotificationsPanel />
          </div>
        </section>
      </div>
    </div>
  );
}
