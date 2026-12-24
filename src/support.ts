import type { FeaturamaClient } from './client';
import type { SupportMessage } from './types';
import { sendWithImages, type LocalImage } from './uploads';
import { generateUUID } from './ui/utils/voterId';

const PAGE_SIZE = 100;

/** A message on its way to the server. Kept outside the screen so closing the chat does not lose it. */
export interface OutgoingSupportMessage {
  clientMessageId: string;
  content: string;
  images: LocalImage[];
  createdAt: string;
  failed: boolean;
}

export interface SupportState {
  messages: SupportMessage[];
  outbox: OutgoingSupportMessage[];
  unreadCount: number;
}

function mergeMessages(current: SupportMessage[], incoming: SupportMessage[]): SupportMessage[] {
  if (incoming.length === 0) return current;
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return Array.from(byId.values()).sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

/** Support state of one project, shared by all client instances with the same key and URL. */
export class SupportStore {
  private state: SupportState = { messages: [], outbox: [], unreadCount: 0 };
  private readonly listeners = new Set<() => void>();
  private cursor: string | null = null;
  private sending: Promise<unknown> = Promise.resolve();

  getState = (): SupportState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  update(change: Partial<SupportState>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener());
  }

  /** Loads new messages and marks them as read. `full` also refreshes the older ones. */
  async sync(client: FeaturamaClient, full: boolean): Promise<void> {
    const imageUrlsExpired = this.state.messages.slice(-PAGE_SIZE).some(({ attachments }) =>
      attachments.some(({ urlExpiresAt }) => Date.parse(urlExpiresAt) < Date.now()));
    const after = full || imageUrlsExpired ? undefined : this.cursor ?? undefined;
    const result = await client.getSupportConversation({ after });
    this.cursor = result.cursor ?? this.cursor;
    this.add(result.messages);
    if (result.conversation?.unreadCount) await client.markSupportRead();
  }

  /** Shows the message at once and resolves to whether it was delivered. */
  send(client: FeaturamaClient, content: string, images: LocalImage[]): Promise<boolean> {
    const message = {
      clientMessageId: generateUUID(),
      content,
      images,
      createdAt: new Date().toISOString(),
      failed: false,
    };
    this.update({ outbox: [...this.state.outbox, message] });
    return this.deliver(client, message);
  }

  retry(client: FeaturamaClient, clientMessageId: string): Promise<boolean> {
    const message = this.state.outbox.find((entry) => entry.clientMessageId === clientMessageId);
    if (!message?.failed) return Promise.resolve(false);
    this.setFailed(clientMessageId, false);
    return this.deliver(client, message);
  }

  private deliver(client: FeaturamaClient, message: OutgoingSupportMessage): Promise<boolean> {
    const { clientMessageId, content, images } = message;
    // One at a time, so messages arrive in the order they were written.
    const delivery = this.sending.then(async () => {
      try {
        const result = await sendWithImages(client, images, (attachmentIds) =>
          client.sendSupportMessage({ clientMessageId, content, attachmentIds }));
        this.add([result.message]);
        return true;
      } catch {
        this.setFailed(clientMessageId, true);
        return false;
      }
    });
    this.sending = delivery;
    return delivery;
  }

  private add(incoming: SupportMessage[]): void {
    const delivered = new Set(incoming.map(({ clientMessageId }) => clientMessageId));
    this.update({
      messages: mergeMessages(this.state.messages, incoming),
      outbox: this.state.outbox.filter(({ clientMessageId }) => !delivered.has(clientMessageId)),
    });
  }

  private setFailed(clientMessageId: string, failed: boolean): void {
    this.update({
      outbox: this.state.outbox.map((entry) =>
        entry.clientMessageId === clientMessageId ? { ...entry, failed } : entry),
    });
  }
}

const stores = new Map<string, SupportStore>();

export function getSupportStore(key: string): SupportStore {
  let store = stores.get(key);
  if (!store) {
    store = new SupportStore();
    stores.set(key, store);
  }
  return store;
}
