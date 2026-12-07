import { defineConfig } from "vitepress";

export default defineConfig({
  title: "PQ-Trivia",
  description: "Write a quiz as plain text. Play it, print it, or grade it.",
  base: "/pq-trivia/",
  cleanUrls: true,
  lastUpdated: true,
  themeConfig: {
    nav: [
      { text: "Start here", link: "/getting-started/quick-start" },
      { text: "Make a quiz", link: "/syntax/overview" },
      { text: "Play, print, share", link: "/guides/exporting" },
      { text: "Appendix", link: "/appendix/" },
    ],
    sidebar: [
      {
        text: "Start here",
        items: [
          { text: "Overview", link: "/" },
          { text: "Five-minute quiz", link: "/getting-started/quick-start" },
          {
            text: "When something goes wrong",
            link: "/guides/troubleshooting",
          },
        ],
      },
      {
        text: "Make a quiz",
        items: [
          { text: "Trivia Syntax", link: "/syntax/overview" },
          { text: "Attribute reference", link: "/syntax/reference" },
          { text: "The wizard", link: "/guides/wizard" },
          { text: "Themes", link: "/guides/themes" },
          { text: "Languages", link: "/guides/languages" },
        ],
      },
      {
        text: "Play, print, share",
        items: [
          { text: "Printing and exporting", link: "/guides/exporting" },
          { text: "Live rooms", link: "/guides/multiplayer" },
          { text: "Offline", link: "/guides/offline" },
          { text: "Accessibility", link: "/guides/accessibility" },
        ],
      },
      {
        text: "Appendix",
        items: [
          {
            text: "For developers and the curious",
            link: "/appendix/",
          },
          { text: "Install", link: "/appendix/install" },
          { text: "Builds", link: "/appendix/builds" },
          { text: "createQuiz", link: "/appendix/api/create-quiz" },
          { text: "Plugins", link: "/appendix/api/plugins" },
          { text: "Migrating from V2", link: "/appendix/migrating-from-v2" },
          { text: "How it works", link: "/appendix/how-it-works" },
          { text: "How we write docs", link: "/STYLE" },
        ],
      },
    ],
    socialLinks: [
      { icon: "github", link: "https://github.com/Pandaqi/pq-trivia" },
    ],
    editLink: {
      pattern: "https://github.com/Pandaqi/pq-trivia/edit/main/docs/:path",
    },
  },
});
