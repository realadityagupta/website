import { Suspense } from "react";
import { AccountMenu, SignedOutMenu } from "@/components/auth/account-menu";
import { SentryIdentity } from "@/components/site/sentry-identity";
import { isAdmin } from "@/lib/auth/admin-access";
import { site } from "@/lib/site";
import { getContinueLesson } from "@/modules/learning/queries";
import { getViewerAccess, planTag } from "@/modules/payments/entitlements";

/** Who's signed in, decided on the server and streamed into the static header. */
async function Account() {
  const viewer = await getViewerAccess();
  if (!viewer) {
    return (
      <>
        <SentryIdentity userId={null} plan="signed-out" />
        <SignedOutMenu nav={site.nav} />
      </>
    );
  }

  const { user, owned } = viewer;
  return (
    <>
      <SentryIdentity userId={user.id} plan={planTag(owned)} />
      <AccountMenu
        user={{ name: user.name, email: user.email, image: user.image }}
        plan={owned.lifetime ? "Lifetime" : owned.allAccess ? "All-Access" : null}
        courseCount={owned.courseIds.size}
        resume={await getContinueLesson(user.id)}
        admin={isAdmin(user)}
        nav={site.nav}
      />
    </>
  );
}

/** The header's account slot. Holds its size while streaming, so nothing jumps. */
export function HeaderAccount() {
  return (
    <Suspense fallback={<span aria-hidden="true" className="block size-9 animate-pulse rounded-full bg-current/10" />}>
      <Account />
    </Suspense>
  );
}
