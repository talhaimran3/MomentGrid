# Homepage

The authenticated dashboard is available at `/`. Its four creation cards open Studio with the matching mode. Workspace navigation exposes the planned sections, and preserves the existing Connections and GitHub Workspace pages.

Production metrics and recent-project data are intentionally not fabricated: persistent project saving, live queue listing, approval, publication, and analytics APIs are pending. These sections explain their current limitations and direct the user to working features.

Existing Google OAuth callback behavior is preserved at the backend. The verified frontend session returns to Home after a new sign-in or to Connections after a channel reconnection. Session storage is used only for the non-sensitive destination preference.

The dashboard and sidebar are responsive; on small devices the Menu button opens the navigation.
