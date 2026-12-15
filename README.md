# Ranndy React Client

A modern, responsive React client for [Ranndy.com](https://ranndy.com), a random name generator designed for creative writing projects. Built with Vite, React, and TypeScript.

## Deploy to production

**Pushing to `main` on [SimonGZ/ranndy-client](https://github.com/SimonGZ/ranndy-client) triggers a Netlify production deploy to [ranndy.com](https://ranndy.com).** There is no separate upload or beta step.

Run the checks locally before committing.

```sh
npm run lint
npm run build
```

Review and commit your changes on `main`. When ready to publish, run `git push origin main`.

Once Netlify finishes, open [ranndy.com](https://ranndy.com), change a filter, and open a name to check that results and statistics load. To verify the exact build, compare the JavaScript and CSS filenames in the live page source with those in `dist/index.html`.

This deploy updates only the frontend. Production uses `https://api.ranndy.com`. The API and PostgreSQL database are managed separately in [ranndy-deployment](https://github.com/SimonGZ/ranndy-deployment).

## Features

*   **Random Name Generation:** Fetches random first and last name pairs from the Ranndy API.
*   **Advanced Filtering:** Filter names by:
    *   Popularity rank (any, high, low)
    *   Frequency (any, high, medium, low)
    *   Gender (any, male, female)
    *   Year of birth
    *   Race/ethnicity
    *   Starting letters for first and last names
*   **Interactive Name Details:** Click on a name to view detailed statistics, including:
    *   Historical popularity charts
    *   Racial distribution charts
*   **Dark Mode:** Switch between light and dark themes for comfortable viewing.
*   **Responsive Design:** The interface is designed to work on both desktop and mobile devices.
*   **URL-based State:** Filters are stored in the URL, so you can share your specific queries.

## Tech Stack

*   **Framework:** [React](https://reactjs.org/)
*   **Build Tool:** [Vite](https://vitejs.dev/)
*   **Language:** [TypeScript](https://www.typescriptlang.org/)
*   **Styling:** [Tailwind CSS](https://tailwindcss.com/)
*   **Charts:** SVG popularity history and surname breakdown bars
*   **Icons:** [Lucide React](https://lucide.dev/guide/packages/lucide-react)
