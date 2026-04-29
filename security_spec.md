# Security Specification for MeetSense AI

## 1. Data Invariants
- Each Meeting must belong to a user (`userId`).
- Transcripts and Summaries can only be created if they reference a valid Meeting ID.
- Users can only read/edit their own meetings, transcripts, and summaries.
- System-generated fields (like transcripts/summaries created by the AI) must be protected.

## 2. The "Dirty Dozen" Payloads (Deny cases)
1. Creating a meeting for another user (`userId` mismatch).
2. Deleting a meeting owned by another user.
3. Accessing a transcript for a meeting the user doesn't own.
4. Overwriting a transcript with junk data.
5. Updating `createdAt` once set.
6. Creating a summary without a `meetingId`.
7. Spoofing `userId` in a create request.
8. Injecting extremely large strings (>1MB) into the `overview` field.
9. Updating `meetingId` of an existing transcript.
10. Listing all meetings without a user filter.
11. Reading summaries of other users' meetings.
12. Creating a meeting with an invalid ID string.

## 3. Test Runner (Conceptual)
The `firestore.rules` will be designed to handle these invariants by using relational checks (fetching the meeting document when verifying transcript access).
