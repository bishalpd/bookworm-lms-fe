# Sign In and Sign Up — UI and validation

Routes: `/sign-in` and `/sign-up`. Both page files and their shared route layout are Server Components; only forms and interactive controls are Client Components. No dependencies or backend files changed.

## Design decision

The subsequently supplied Sign In/Sign Up reference replaces the initial provisional single-panel layout. Desktop now uses a 780×480 split white/black panel: Sign In form left, white BookWorm branding and outlined SIGN UP link right; Sign Up reverses the panels and uses a compact paired-field grid. The inward black panel corners are rounded. Sign In has the small black logo mark above “Welcome Back !!”; Sign Up has a logo mark beside its heading. The dark design-board canvas and captions are excluded; the application canvas remains the established light gray. There is no decorative shadow, illustration or gradient.

Below 700px the form appears above the black branding panel, and below 380px the paired registration fields become one column. Tall forms scroll normally instead of clipping content; text inputs use 16px on small screens to avoid browser focus zoom. Labels are visually hidden while remaining associated with inputs, following the supplied placeholder treatment. Keyboard focus remains visible. Mobile adaptations are implementation decisions because the new reference supplies desktop layouts only.

The pages reuse `BrandLogo` without changing its artwork. It is the **existing temporary SVG approximation**, not an original supplied brand asset. No original logo/font assets were found in the repository. Bundled Montserrat remains the provisional font already used elsewhere. These asset limitations prevent a claim of exact visual parity.

The new Sign Up picture shows First Name, Last Name and Contact No, but the verified backend accepts a single `name` and no contact number. This design update preserves Name, Email, Username, Password and frontend-only Confirm Password. The unsupported Forgot password link is omitted. No backend or authentication behavior changed.

## Verified contracts and validation

- FastAPI login accepts `application/x-www-form-urlencoded`, field `username`, plus `password`. The auth service accepts either a username or email in that identifier field; the UI label is “Username or email.” Sign In requires a nonblank identifier and a nonempty password without imposing registration length rules on existing passwords.
- Public registration requires `name` (2–100), `username` (3–50, letters/numbers/underscores), valid email and password (8–128). The backend chooses the `member` role. There is no role selector or client-selected role.
- Confirm password is validated only in the frontend. `toRegistrationInput` strips confirmation and unexpected fields before the prepared action callback is called.
- Remember Me, Forgot Password, verification and password-reset flows are absent because the backend does not supply those contracts.

`features/auth/auth.schema.ts` is now the single auth schema module, replacing `auth.schemas.ts`; existing services/actions/hooks import the new path. `auth.types.ts` holds inferred input types, form props and the serializable action result type. Ant Design Form remains the only form library. Field validators reuse Zod; Ant attaches field messages to input IDs and focuses the first invalid field. The confirm field revalidates when the password changes.

## Connected authentication

The route pages now pass real `signInAction` and `signUpAction` functions. The server validates all inputs with Zod and calls the verified FastAPI contracts. Sign In creates the HttpOnly session, verifies backend identity/role and selects an authorized dashboard; Sign Up creates a member account and returns to Sign In with feedback. No credentials or tokens are logged or placed in browser storage/state.

Reusable form callbacks return typed expected errors or a fixed internal redirect destination, never an access token or backend user record. Client-side navigation follows server-selected destinations after clearing cached user data. Public registration remains separate from admin Add User, and Client Components never call FastAPI directly. Full session behavior and limitations are documented in AUTHENTICATION.md.

`useAuthSubmission` handles pending state, disables controls and uses a synchronous ref guard against repeated submissions. It preserves inputs on errors, maps safe backend field errors and displays duplicate-account messages. Successful forms clear passwords before navigation. End-to-end actions are tested against an isolated backend fixture; actual database accounts were not used.

Shared components live under `features/auth/components`: `AuthLayout`, `AuthInput`, `AuthPasswordInput`, `AuthButton`, `AuthFormError`, `AuthFormStatus`, `SignInForm`, and `SignUpForm`. Password visibility uses a real keyboard-accessible button with a dynamic accessible name and `aria-pressed`. Autofill uses `username`, `current-password`, `name`, `email` and `new-password` appropriately.

## Verification

Playwright captures both routes at 1440×810, 768×1024, 390×844 and 320×568 under `test-results/visual/auth-*.png`. Tests verify no horizontal overflow, logo visibility, a reachable submit button, links, field validation, keyboard visibility toggling, autocomplete, confirmation exclusion and safe feedback. Auth integration tests additionally verify real Server Action calls against the fixture, private cookie handling, redirects, registration and logout. On short screens full-page captures are taller because the form scrolls.

Run `npm run lint`, `npm run typecheck`, `npm run build`, and `npm test`. To run auth UI checks alone: `npx playwright test tests/auth.spec.tsx`; full flows are in `tests/auth-integration.spec.ts`. The fixture backend is isolated from the real database. Auth screenshots are review artifacts, not approved pixel-diff baselines; remaining logo/font differences are documented.
