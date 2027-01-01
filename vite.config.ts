import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { cloudflare } from "@cloudflare/vite-plugin";

// Somente propriedades internas da interface. IDs, campos persistidos e chaves de dataset
// precisam conservar o nome original para manter a compatibilidade do aplicativo.
const internalUiProperties = `
addContainerOpen addItemCatalogFilter addItemCatalogScrollTop addItemCatalogSearch
addItemCatalogTierFilter addItemToCompartmentId addResourceModalOpen armorReplacement
attributeDetailId backupError backupRestoreOpen characterConditionPickerOpen
characterConditionPickerSearch characterCreationActiveAttributeId characterCreationAncestryIds characterCreationAncestrySearch
characterCreationAttributeTokenIds characterCreationAttributeValues characterCreationBottomFeatureId characterCreationCardDomainId
characterCreationCardIds characterCreationClassId characterCreationCommunity characterCreationCommunityId
characterCreationCommunityPackId characterCreationCommunitySearch characterCreationDefinitionSelections characterCreationError
characterCreationExpandedCardId characterCreationExperiences characterCreationName characterCreationOpen
characterCreationPortraitImage characterCreationStep characterCreationSubclassId characterCreationTopFeatureId
characterImportError characterImportOpen characterPortraitModalOpen characterPortraitPreviewOpen
characterSelectionOpen characterTransformationDetailOpen characterTransformationError characterTransformationPickerOpen
characterTransformationRemoveOpen characterTransformationSelectedId compendiumAncestryPreviewId compendiumAncestrySearch
compendiumCardSearch compendiumCommunityPackId compendiumCommunityPreviewId
compendiumCommunitySearch compendiumConditionPreviewId compendiumConditionSearch compendiumItemAdditionalFilters
compendiumItemSearch
compendiumTransformationPreviewId compendiumTransformationSearch compendiumView contentImportError
contentImportOpen deletingCompendiumAncestryId deletingCompendiumCardId deletingCompendiumClassId
deletingCompendiumCommunityId deletingCompendiumConditionId deletingCompendiumItemId deletingCompendiumTransformationId
deletingInstalledPackError deletingInstalledPackId deletingInstalledPackImpact deletingItemQuantity
duplicatingCompendiumItemId editingCompendiumAncestryId editingCompendiumCardId editingCompendiumClassId
editingCompendiumCommunityId editingCompendiumConditionId editingCompendiumItemId editingCompendiumTransformationId
escapeHtml featureActivationError gameMarkerDieDialog
inventorySearch itemDefinitionModalOpen lastPlayerPage pendingBackup
pendingCharacterImport pendingContentImport pendingPackBundles pendingPackImportImpact
preserveMainScroll progressionCardDomainFilter progressionCardPickerExpandedId progressionCardPickerMode
progressionCardPickerScrollTop progressionCardPickerSelectionId progressionCardPickerTier progressionCardTierFilter
progressionCompletionLevel progressionDraft progressionError progressionHistoryOpen
progressionMulticlassDraft progressionMulticlassOpen progressionMulticlassTier progressionPicker
progressionPickerIds progressionPickerTier progressionStanceChoices progressionStep
progressionSwapFromCardId progressionSwapToCardId progressionTierExperience progressionTierExperienceError
progressionTierExperienceOpen refreshCatalog removeAllInstalledPacksError removeAllInstalledPacksImpact
removeAllInstalledPacksOpen render renderResources resolveCharacterSheet
restChoices restDialogKind restError restKindChangePending
restLoadoutDetailCardId restLoadoutDraftIds restLoadoutStage restSaving
saveCharacter storedDiceDialog
`.trim().split(/\s+/);

export default defineConfig(({ mode }) => ({
  base: "/",
  build: {
    // Vite 8 baseline: Safari 16.4+, Chrome/Edge 111+ e Firefox 114+.
    target: ["chrome111", "edge111", "firefox114", "safari16.4"]
  },
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: { minify: { mangleProps: { include: new RegExp(`^(?:${internalUiProperties.join("|")})$`) } } }
        }
      }
    }
  },
  plugins: [
    ...(mode === "test" || mode === "development" ? [] : [cloudflare()]),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "SoulForge",
        short_name: "SoulForge",
        description: "Companion offline para personagens de Daggerheart.",
        theme_color: "#070b10",
        background_color: "#070b10",
        display: "standalone",
        orientation: "landscape-primary",
        start_url: ".",
        icons: [
          {
            src: "pwa-192x192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png"
          },
          {
            src: "pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable"
          }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,jpg,jpeg,png,svg,webp,json}"],
        globIgnores: ["assets/classes/**/*-banner.webp"],
        manifestTransforms: [async (entries) => ({
          manifest: entries.filter(({ url }) => !/^assets\/cards\/generic\/[^/]+\.(?:webp|jpe?g|png)$/.test(url) || url.endsWith(".thumb.webp")),
          warnings: []
        })],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/classes\/.*-banner\.webp$/,
            handler: "CacheFirst",
            options: {
              cacheName: "class-detail-artwork",
              expiration: {
                maxEntries: 16,
                maxAgeSeconds: 60 * 60 * 24 * 90
              }
            }
          },
          {
            urlPattern: ({ url }) => url.origin === globalThis.location.origin && /^\/assets\/cards\/generic\/[^/]+\.(?:webp|jpe?g|png)$/.test(url.pathname) && !url.pathname.endsWith(".thumb.webp"),
            handler: "CacheFirst",
            options: {
              cacheName: "card-detail-artwork",
              expiration: {
                maxEntries: 64,
                maxAgeSeconds: 60 * 60 * 24 * 90
              }
            }
          }
        ],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true
      },
      devOptions: {
        enabled: mode === "full"
      }
    })
  ]
}));
