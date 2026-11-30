import PostHog from "posthog-react-native"

/**
 * Anonymous usage statistics: screen views and how sessions go, never names,
 * addresses, keys, typed text or anything on the computer's screen. No person
 * profiles, no session replay. On for everyone: optIn() also clears the
 * opt-out that the old "Share usage statistics" toggle saved.
 */
const posthog = new PostHog("phc_CgPN6GEjcAmbeVNni29PgWcoRnSM3MUrCu8FTxRDtXCh", {
  host: "https://z.tetramo.com",
  personProfiles: "never",
  enableSessionReplay: false,
  before_send: (event) => event && {...event, properties: {...event.properties, surface: "mobile"}},
})
void posthog.optIn()

type Properties = Record<string, string | number | boolean>

export function trackScreen(name: string) {
  posthog.screen(name)
}

export function track(event: string, properties?: Properties) {
  posthog.capture(event, properties)
}
