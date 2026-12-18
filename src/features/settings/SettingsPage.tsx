import { Download, LogOut, Moon, Sun, SunMoon, X } from "lucide-react";
import type { ReactNode } from "react";
import { capitalize } from "../../lib/units";
import { Button, IconButton } from "../../ui/Button";
import { Chip, ChipRow } from "../../ui/Chip";
import { Card, Page } from "../../ui/Page";
import { PageHeader } from "../../ui/PageHeader";
import { OrderedListEditor } from "../../ui/OrderedListEditor";
import { Skeleton, SkeletonRows } from "../../ui/Skeleton";
import { useAuth } from "../auth/useAuth";
import { setAlwaysAtHome, useCatalog } from "../ingredients/catalog";
import { useInstallPrompt } from "../pwa/useInstallPrompt";
import { NEW_SECTION_PLACEHOLDER, saveSections, useSections } from "./sections";
import s from "./SettingsPage.module.css";
import { useTheme, type ThemePreference } from "./useTheme";

const THEMES: { value: ThemePreference; label: string; icon: ReactNode }[] = [
  { value: "system", label: "System", icon: <SunMoon /> },
  { value: "light", label: "Light", icon: <Sun /> },
  { value: "dark", label: "Dark", icon: <Moon /> },
];

export function SettingsPage() {
  const { user, signOut } = useAuth();
  const install = useInstallPrompt();
  const theme = useTheme();
  const { sections, loading: sectionsLoading } = useSections();
  const { alwaysAtHome } = useCatalog();

  return (
    <>
      <PageHeader title="Settings" />
      <Page>
        <div className={s.columns}>
          <div className={s.stack}>
            <Card title="Store sections">
              <p className={s.hint}>
                Drag the sections into the order you walk through your store. The shopping list
                follows this order.
              </p>
              {/* Not before they load: an edit would save the defaults over the saved sections. */}
              {sectionsLoading ? (
                <Skeleton label="Loading the store sections">
                  <SkeletonRows count={5} boxed />
                </Skeleton>
              ) : (
                <OrderedListEditor
                  items={sections}
                  onSave={saveSections}
                  noun="section"
                  placeholder={NEW_SECTION_PLACEHOLDER}
                />
              )}
            </Card>
            <Card title="Always at home">
              <p className={s.hint}>
                {alwaysAtHome.length > 0
                  ? "New shopping lists leave these out. Remove one to list it again."
                  : "Nothing yet. Tap an item on the shopping list and choose “We always have this”."}
              </p>
              {alwaysAtHome.length > 0 && (
                <ul className={s.always}>
                  {alwaysAtHome.map((name) => (
                    <li key={name} className={s.alwaysRow}>
                      <span className={s.alwaysName}>{capitalize(name)}</span>
                      <IconButton
                        label={`Remove ${name}`}
                        onClick={() => setAlwaysAtHome(name, false)}
                      >
                        <X />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <div className={s.stack}>
            <Card title="App">
              <div className={s.group}>
                <h3 className={s.heading}>Theme</h3>
                <ChipRow>
                  {THEMES.map(({ value, label, icon }) => (
                    <Chip
                      key={value}
                      icon={icon}
                      selected={theme.preference === value}
                      onClick={() => theme.setPreference(value)}
                    >
                      {label}
                    </Chip>
                  ))}
                </ChipRow>
              </div>
              {!install.isStandalone && (
                <Button icon={<Download />} onClick={install.show}>
                  Install app
                </Button>
              )}
            </Card>
            <Card title="Account">
              <div className={s.account}>
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    className={s.avatar}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className={s.avatar}>{user?.displayName?.[0] ?? "?"}</span>
                )}
                <span className={s.who}>
                  <strong>{user?.displayName}</strong>
                  <span className={s.hint}>{user?.email}</span>
                </span>
              </div>
              <Button icon={<LogOut />} onClick={signOut}>
                Sign out
              </Button>
            </Card>
          </div>
        </div>
      </Page>
    </>
  );
}
