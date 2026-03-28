## ADDED Requirements

### Requirement: Full-text search with PostgreSQL tsvector
The system SHALL index KB articles using a PostgreSQL tsvector GIN index and return results ranked by relevance.

#### Scenario: Search returns ranked results
- **WHEN** a user submits a search query on the KB list page
- **THEN** the API SHALL execute a `plainto_tsquery` search against the tsvector index
- **AND** results SHALL be ordered by `ts_rank` descending

#### Scenario: Archived articles excluded from search
- **WHEN** a search query matches an archived article
- **THEN** the archived article SHALL NOT appear in search results

#### Scenario: Empty query returns recent articles
- **WHEN** a user submits an empty search query
- **THEN** the API SHALL return articles ordered by `updatedAt` descending with no full-text filter

### Requirement: Suggested articles during ticket creation
The system SHALL suggest relevant KB articles while a user is creating a ticket, using fuzzy match on title and description.

#### Scenario: Suggestions appear as user types
- **WHEN** a user types at least 3 characters in the ticket title or description field
- **THEN** `GET /api/kb/suggest?q=` SHALL return up to 5 matching articles
- **AND** the suggestions SHALL appear in a dropdown below the field

#### Scenario: No suggestions for short input
- **WHEN** the user has typed fewer than 3 characters
- **THEN** no suggestion request SHALL be made and the dropdown SHALL be hidden

### Requirement: Article recommendations on self-service portal
The system SHALL display article recommendations on the portal based on most-viewed and recently-updated articles.

#### Scenario: Most-viewed articles shown
- **WHEN** a user visits the self-service portal
- **THEN** the top 5 articles by `viewCount` SHALL appear in a "Popular Articles" section

#### Scenario: Recently-updated articles shown
- **WHEN** a user visits the self-service portal
- **THEN** the 5 most recently updated published articles SHALL appear in a "Recently Updated" section

### Requirement: Search analytics — zero-result tracking
The system SHALL record search queries that return zero results for content gap analysis.

#### Scenario: Zero-result search recorded
- **WHEN** a search query returns no results
- **THEN** the query string, timestamp, and user ID SHALL be recorded via `POST /api/kb/analytics/zero-results`

#### Scenario: Admin views zero-result report
- **WHEN** an admin navigates to the KB analytics page
- **THEN** they SHALL see a list of zero-result queries sorted by frequency descending

### Requirement: Article helpfulness rating
The system SHALL allow users to rate articles as helpful (thumbs up) or not helpful (thumbs down).

#### Scenario: User submits thumbs up
- **WHEN** a user clicks the thumbs-up button on an article
- **THEN** `POST /api/kb/[id]/feedback` SHALL record the rating
- **AND** the thumbs-up count SHALL increment in the UI

#### Scenario: User changes their rating
- **WHEN** a user who previously rated an article clicks the opposite rating
- **THEN** the previous rating SHALL be replaced and counts SHALL update accordingly

#### Scenario: User cannot rate twice with same value
- **WHEN** a user clicks the same rating button they already selected
- **THEN** the rating SHALL be toggled off (removed) and the count SHALL decrement

### Requirement: Article view count and unique viewer count
The system SHALL track total view count and unique viewer count per article.

#### Scenario: View recorded on article open
- **WHEN** a user opens an article detail page
- **THEN** `POST /api/kb/[id]/view` SHALL increment `viewCount`
- **AND** if this is the user's first view of this article, `uniqueViewerCount` SHALL also increment

### Requirement: Comment threads on articles
The system SHALL support threaded comments on KB articles.

#### Scenario: User posts a comment
- **WHEN** a user submits a comment on an article
- **THEN** the comment SHALL be saved and appear in the comment thread below the article body

#### Scenario: User replies to a comment
- **WHEN** a user replies to an existing comment
- **THEN** the reply SHALL be nested under the parent comment

### Requirement: KB quality score
The system SHALL compute a quality score (0–100) for each article based on recency, rating, and view count.

#### Scenario: Quality score displayed on article
- **WHEN** an article detail page is loaded
- **THEN** the quality score SHALL be displayed in the article sidebar

#### Scenario: Quality score formula
- **GIVEN** an article with `updatedAt`, `thumbsUp`, `thumbsDown`, and `viewCount`
- **THEN** `qualityScore = recencyScore(40) + ratingScore(40) + viewScore(20)`
  - `recencyScore`: 40 if updated within 30 days, decaying linearly to 0 at 180 days
  - `ratingScore`: `(thumbsUp / (thumbsUp + thumbsDown)) * 40`, 0 if no votes
  - `viewScore`: `min(viewCount / 100, 1) * 20`
