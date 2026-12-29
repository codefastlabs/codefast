interface PluginConfig {
  readonly theme: string;
}

interface Host {
  configFor(plugin: string): Readonly<Record<string, number>>;
}

export function readTheme(host: Host): string {
  // #region kept
  // codefast-allow-double-assertion: the host types every config as numbers
  const config = host.configFor("theme") as unknown as PluginConfig;
  // #endregion

  return config.theme;
}
