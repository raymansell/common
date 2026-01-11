import { JetStreamClient } from '@nats-io/jetstream';
import { Subjects } from './subjects.js';

interface Event {
  subject: Subjects;
  data: any;
}

export abstract class Publisher<T extends Event> {
  abstract subject: T['subject'];
  protected jsClient: JetStreamClient;

  constructor(jsClient: JetStreamClient) {
    this.jsClient = jsClient;
  }

  async publish(data: T['data']) {
    await this.jsClient.publish(this.subject, JSON.stringify(data));

    console.log(`Event published to subject ${this.subject}`);
  }
}
