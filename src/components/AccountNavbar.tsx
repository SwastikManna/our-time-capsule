import SiteHeader, { ACCOUNT_LINKS } from "@/components/SiteHeader";

/** The account area's top bar is the landing page header, so moving between them feels like one place. */
export default function AccountNavbar() {
  return <SiteHeader links={ACCOUNT_LINKS} sticky />;
}
