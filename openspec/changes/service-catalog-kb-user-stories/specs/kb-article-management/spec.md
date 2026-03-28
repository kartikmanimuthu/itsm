## ADDED Requirements

### Requirement: Rich-text article editor
The system SHALL provide a TipTap-powered editor at `/kb/new` and `/kb/[id]/edit` supporting code blocks, tables, images, and video embeds.

#### Scenario: Author creates an article with a code block
- **WHEN** an author inserts a code block in the TipTap editor and saves
- **THEN** the article body SHALL be stored as HTML with a `<pre><code>` block
- **AND** the article detail page SHALL render it with syntax highlighting

#### Scenario: Author embeds an image
- **WHEN** an author uploads an image via the editor toolbar
- **THEN** the image SHALL be uploaded to `/api/upload` and embedded as an `<img>` tag in the article body

#### Scenario: Author embeds a video
- **WHEN** an author pastes a YouTube or Vimeo URL into the video embed dialog
- **THEN** the editor SHALL insert an iframe embed node in the article body

#### Scenario: Author inserts a table
- **WHEN** an author inserts a table via the editor toolbar
- **THEN** the table SHALL be stored as an HTML `<table>` and rendered correctly on the detail page

### Requirement: Article categories and tags with hierarchical category tree
The system SHALL support hierarchical categories (parent → child) and free-form tags on KB articles.

#### Scenario: Category tree navigation
- **WHEN** a user browses the KB category tree
- **THEN** parent categories SHALL expand to show child categories
- **AND** selecting a category SHALL filter the article list to that category and its descendants

#### Scenario: Tag filtering
- **WHEN** a user clicks a tag on an article
- **THEN** the KB list SHALL filter to articles sharing that tag

### Requirement: Article lifecycle
The system SHALL enforce the lifecycle: Draft → Under Review → Published → Archived.

#### Scenario: Author submits for review
- **WHEN** an author transitions an article from Draft to Under Review
- **THEN** the assigned reviewer SHALL receive an in-app notification

#### Scenario: Reviewer publishes article
- **WHEN** a reviewer transitions an article from Under Review to Published
- **THEN** the article SHALL become visible to all users in search and browse

#### Scenario: Invalid transition blocked
- **WHEN** a user attempts to transition an article from Draft directly to Published
- **THEN** the API SHALL return a 422 error and the transition SHALL not occur

#### Scenario: Article archived
- **WHEN** an article is transitioned to Archived
- **THEN** it SHALL no longer appear in search results or the public KB list
- **AND** it SHALL remain accessible via direct URL with an "Archived" banner

### Requirement: Version history with diff view and rollback
The system SHALL store a version snapshot on every save and provide a diff view and rollback capability.

#### Scenario: Version list shown
- **WHEN** an author opens the version history panel on an article
- **THEN** all saved versions SHALL be listed with timestamp and author name

#### Scenario: Diff view between versions
- **WHEN** an author selects a version to compare
- **THEN** the system SHALL display a line-by-line diff between that version and the current body
- **AND** added lines SHALL be highlighted green and removed lines red

#### Scenario: Rollback to a version
- **WHEN** an author clicks "Restore this version"
- **THEN** the article body SHALL be replaced with the selected version's snapshot
- **AND** a new version entry SHALL be created recording the rollback

### Requirement: Article ownership and review assignment
The system SHALL support assigning an owner and a reviewer to each article.

#### Scenario: Owner assigned
- **WHEN** an article has an `ownerId` set
- **THEN** the owner's name SHALL appear in the article sidebar
- **AND** review reminder notifications SHALL be sent to the owner

#### Scenario: Reviewer assigned
- **WHEN** an article is transitioned to Under Review with a `reviewerId` set
- **THEN** the reviewer SHALL receive an in-app notification to review the article

### Requirement: Scheduled review reminders
The system SHALL notify the article owner when `nextReviewAt` is past.

#### Scenario: Review reminder triggered on fetch
- **WHEN** `GET /api/kb/[id]` is called and `nextReviewAt < now`
- **THEN** a `REVIEW_DUE` notification SHALL be created for the article owner (at most once per 24 h)
- **AND** the API response SHALL include `reviewReminderDue: true`

#### Scenario: Reminder banner shown in UI
- **WHEN** the article detail page receives `reviewReminderDue: true`
- **THEN** a dismissible banner SHALL appear prompting the owner to review the article
