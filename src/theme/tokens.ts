export const tokens = {
  black: "#000000",
  canvas: "#f0f0f0",
  surface: "#ffffff",
  secondary: "#d4d4d4",
  text: "#171717",
  muted: "#666666",
  divider: "#808080",
  border: "#e8e8e8",
  borrowed: "#3c3c3c",
  returned: "#17191a",
};
export const antTheme = {
  token: {
    motion: false,
    colorPrimary: tokens.black,
    colorText: tokens.text,
    colorBgLayout: tokens.canvas,
    borderRadius: 5,
    fontFamily: "Montserrat, Arial, sans-serif",
    fontSize: 12,
    controlHeight: 30,
  },
  components: {
    Button: { primaryShadow: "none", defaultShadow: "none" },
    Modal: { boxShadow: "none" },
    Table: { headerBg: "#ffffff", rowHoverBg: "#fafafa", cellPaddingBlock: 13 },
  },
};
