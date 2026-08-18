/**
 * Pluggable interface for ingesting inbound support emails into the ticketing system.
 *
 * Implementation is a Phase 2 concern. The planned MVP is IMAP polling, run as a scheduled
 * BullMQ job — it works with any mailbox provider and is the easiest option to develop/test
 * locally against Mailhog. A production AWS-native alternative (SES inbound rule -> S3 ->
 * Lambda) could later implement this same interface without changing any ticket/domain-layer
 * logic, since callers only ever depend on this interface, never on how messages actually
 * arrive.
 */

export interface InboundEmailAttachment {
  fileName: string;
  mimeType: string;
  content: Buffer;
}

export interface InboundEmailMessage {
  messageId: string;
  inReplyTo?: string;
  references?: string[];
  from: string;
  to: string[];
  subject: string;
  textBody: string;
  htmlBody?: string;
  attachments: InboundEmailAttachment[];
  receivedAt: Date;
}

export interface EmailIngestionResult {
  /** The ticket the message was filed under — matched via subject/threading, or newly created. */
  ticketId: string;
  createdNewTicket: boolean;
}

export interface EmailIngestionService {
  /** Polls the configured mailbox for new messages and ingests each one. Called on a schedule. */
  pollInbox(): Promise<EmailIngestionResult[]>;

  /**
   * Ingests a single already-fetched message: matches it to an existing ticket via the ticket
   * number in the subject line or email threading headers (In-Reply-To/References), or creates
   * a new ticket if no match is found.
   */
  ingestMessage(message: InboundEmailMessage): Promise<EmailIngestionResult>;
}

/** DI token to bind against — Phase 2 will provide a concrete IMAP-based implementation. */
export const EMAIL_INGESTION_SERVICE = Symbol("EMAIL_INGESTION_SERVICE");
