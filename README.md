# Content Pulse - PDF Viewer with Analytics

A comprehensive Angular application that provides PDF viewing capabilities with full analytics tracking. Built with Angular 19, PDF.js, and Angular Material.

## 🚀 Features

### PDF Viewer
- Load PDFs via URL query parameters
- Smooth scrolling with lazy loading
- Responsive design (mobile + desktop)
- Download functionality
- Adaptive canvas rendering on resize

### Analytics Tracking
The application tracks the following events:
- **Page Opened/Closed**: Tracks when pages become visible
- **Time on Page**: Measures time spent on each page
- **Scroll Depth**: Tracks scroll milestones (10%, 25%, 50%, 75%, 100%)
- **Download Clicks**: Records when users download the PDF
- **Viewer Focus/Blur**: Tracks when users switch tabs/windows
- **Viewer Closed**: Captures when the viewer is closed/unloaded

### Analytics Dashboard
- **User List**: View all users sorted by latest visit
- **User Details**: Visual analytics for each user including:
  - Total time spent
  - Pages viewed
  - Session count
  - Max scroll depth
  - Time per page chart
  - Page view frequency chart
  - Session history with expandable details

## 📦 Installation

### Prerequisites
- Node.js (v20.11.1+ recommended)
- npm (v8.0.0+)

### Setup

1. Clone the repository and navigate to the project directory:
```bash
cd content-pulse
```

2. Install dependencies (already installed):
```bash
npm install
```

The following key dependencies are included:
- `pdfjs-dist`: PDF rendering
- `uuid`: Session ID generation
- `@angular/material`: UI components

## 🎯 Usage

### Running the Application

Start the development server:
```bash
npm start
```

The application will be available at `http://localhost:4200/`

### Viewing a PDF

Navigate to the viewer with PDF URL and token parameters:
```
http://localhost:4200/viewer?pdf=PDF_URL&token=USER_TOKEN
```

**Working Examples (with CORS enabled):**
```
# Mozilla PDF.js Demo PDF
http://localhost:4200/viewer?pdf=https://mozilla.github.io/pdf.js/web/compressed.tracemonkey-pldi-09.pdf&token=user123

# Another working example
http://localhost:4200/viewer?pdf=https://arxiv.org/pdf/1706.03762.pdf&token=user456
```

**Note:** The PDF URL must be from a server that allows CORS (cross-origin requests). Many PDF hosting services block CORS for security reasons. If you get a CORS error, the PDF server needs to include `Access-Control-Allow-Origin` headers.

**Parameters:**
- `pdf` (required): The URL of the PDF to load
- `token` (optional): User identifier for tracking (defaults to "anonymous")

### Viewing Analytics

1. Navigate to the analytics dashboard:
```
http://localhost:4200/analytics
```

2. Click on any user card to view detailed analytics for that user

## 🏗️ Project Structure

```
src/app/
├── components/
│   ├── pdf-viewer/                    # PDF viewer component
│   │   ├── toolbar/                   # Toolbar with download button
│   │   ├── pdf-viewer.component.ts
│   │   ├── pdf-viewer.component.html
│   │   └── pdf-viewer.component.scss
│   └── analytics-dashboard/           # Analytics dashboard
│       ├── user-analytics/            # Detailed user analytics
│       ├── analytics-dashboard.component.ts
│       ├── analytics-dashboard.component.html
│       └── analytics-dashboard.component.scss
├── services/
│   ├── analytics.service.ts           # Analytics event tracking
│   ├── pdf-loader.service.ts          # PDF.js integration
│   └── storage.service.ts             # Local storage management
├── models/
│   ├── viewer-event.model.ts          # Event type definitions
│   ├── user-session.model.ts          # Session data models
│   └── analytics-summary.model.ts     # Analytics summary models
├── utils/
│   ├── intersection-tracker.ts        # Page visibility tracking
│   └── scroll-depth-tracker.ts        # Scroll depth tracking
└── app.routes.ts                      # Application routes
```

## 📊 Analytics Data Storage

Analytics data is stored in the browser's **localStorage** under the key `pdf-analytics`.

### Data Structure
```typescript
{
  "user-token": {
    token: string,
    sessions: [
      {
        sessionId: string,
        timestamp: number,
        pdfUrl: string,
        token: string,
        events: ViewerEvent[]
      }
    ]
  }
}
```

### Clearing Data
To clear all analytics data, open the browser console and run:
```javascript
localStorage.removeItem('pdf-analytics');
```

## 🔧 Development

### Testing Analytics Events

You can subscribe to analytics events in the browser console:

```javascript
// This needs to be done by injecting the service into a component
// Example in pdf-viewer.component.ts:
this.analyticsService.events$.subscribe(event => {
  console.log('Analytics Event:', {
    type: event.eventName,
    timestamp: event.timestamp,
    payload: event.payload
  });
});
```

### Build for Production

```bash
npm run build
```

The build artifacts will be stored in the `dist/` directory.

## 🎨 Customization

### Changing Theme Colors

Edit `src/styles.scss` to customize Material theme:

```scss
$content-pulse-primary: mat.define-palette(mat.$indigo-palette);
$content-pulse-accent: mat.define-palette(mat.$pink-palette, A200, A100, A400);
```

### Adjusting PDF Scale

Edit `src/app/components/pdf-viewer/pdf-viewer.component.ts`:

```typescript
const viewport = page.getViewport({ scale: 1.5 }); // Change scale here
```

## 📝 Routes

- `/` - Redirects to `/analytics`
- `/viewer?pdf=URL&token=TOKEN` - PDF viewer
- `/analytics` - Analytics dashboard (user list)
- `/analytics/user/:token` - Detailed user analytics

## 🔍 Key Features Implementation

### Page Tracking
- Uses `IntersectionObserver` with 50% threshold
- Automatically tracks when pages enter/leave viewport
- Calculates time spent on each page

### Scroll Depth
- Tracks predefined milestones: 10%, 25%, 50%, 75%, 100%
- Only emits each milestone once per session

### Focus/Blur
- Uses window `focus` and `blur` events
- Tracks when user switches tabs or windows

### Before Unload
- Captures `beforeunload` event
- Saves final session data before page closes

## 🐛 Troubleshooting

### PDF Not Loading
- Ensure the PDF URL is publicly accessible
- Check CORS settings on the PDF server
- Verify the URL is correct in the query parameter

### Analytics Not Saving
- Check browser localStorage is enabled
- Verify no browser extensions are blocking localStorage
- Check browser console for errors

### Material Icons Not Showing
- Ensure internet connection (icons loaded from Google Fonts)
- Check if fonts.googleapis.com is accessible

## 📄 License

This project is part of a POC and is for demonstration purposes.

## 🤝 Contributing

This is a proof-of-concept project. For production use, consider:
- Adding backend API for analytics storage
- Implementing user authentication
- Adding data export functionality
- Implementing real-time analytics updates
- Adding more visualization options (charts, graphs)

---

**Built with ❤️ using Angular 19, PDF.js, and Angular Material**
