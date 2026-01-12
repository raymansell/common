import {
  AckPolicy,
  DeliverPolicy,
  JetStreamClient,
  JetStreamManager,
  JsMsg,
} from '@nats-io/jetstream';
import { Subjects } from './subjects.js';
import { nanos } from '@nats-io/transport-node';

interface Event {
  subject: Subjects;
  data: any;
}

export abstract class Listener<T extends Event> {
  abstract subject: T['subject'];
  abstract queueGroupName: string; // not really acting as a queue group as in NATS core
  abstract onMessage(data: T['data'], msg: JsMsg): Promise<void>;
  protected jsManager: JetStreamManager;
  protected jsClient: JetStreamClient;
  protected ackWait = 5 * 1000;

  constructor(jsManager: JetStreamManager, jsClient: JetStreamClient) {
    this.jsManager = jsManager;
    this.jsClient = jsClient;
  }

  async listen() {
    // find the stream that stores a specific subject
    const stream = await this.jsManager.streams.find(this.subject);

    // aparently restarting a pod doesn't cause consumers to be re-added?
    const consumerInfo = await this.jsManager.consumers.add(stream, {
      durable_name: `durable-consumer:${this.queueGroupName}:${this.subject}`,
      filter_subject: this.subject,
      ack_policy: AckPolicy.Explicit,
      deliver_policy: DeliverPolicy.All,
      ack_wait: nanos(this.ackWait),
      // deliver_group: this.queueGroupName // do i need this? i did not have this issue https://globant.udemy.com/course/microservices-with-node-js-and-react/learn/lecture/19124592#questions/12755303 @7:00
    });

    const consumer = await this.jsClient.consumers.get(
      stream,
      consumerInfo.name
    );

    while (true) {
      console.log(
        `[${consumerInfo.name}] Waiting for ${this.subject} messages...`
      );
      const messages = await consumer.consume();
      try {
        for await (const msg of messages) {
          console.log(`Message received: ${this.subject} / ${stream}`);
          console.log(msg.seq, msg.string());
          const parsedData = msg.json();
          // we're awaiting since the iterator for processing messages will not yield a new message until the body of the loop completes (per @nats-io/jetstream docs: https://github.com/nats-io/nats.js/blob/main/jetstream/README.md)
          await this.onMessage(parsedData, msg); // msg is ack'd in this handler
        }
      } catch (err) {
        if (err instanceof Error) {
          console.error(`consume failed: ${err.message}`);
        } else {
          console.error('An unknown error occurred:', err);
        }
      }
    }
  }
}
