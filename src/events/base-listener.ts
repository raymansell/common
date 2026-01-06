import {
  AckPolicy,
  DeliverPolicy,
  JetStreamClient,
  JetStreamManager,
  JsMsg,
} from '@nats-io/jetstream';
import { Subjects } from './subjects.js';

interface Event {
  subject: Subjects;
  data: any;
}

export abstract class Listener<T extends Event> {
  abstract subject: T['subject'];
  abstract queueGroupName: string;
  abstract stream: string;
  abstract onMessage(data: T['data'], msg: JsMsg): void;
  private jsManager: JetStreamManager;
  private jsClient: JetStreamClient;

  protected ackWait = 5 * 1000;

  constructor(jsManager: JetStreamManager, jsClient: JetStreamClient) {
    this.jsManager = jsManager;
    this.jsClient = jsClient;
  }

  async listen() {
    const consumerInfo = await this.jsManager.consumers.add(this.stream, {
      durable_name: this.queueGroupName,
      ack_policy: AckPolicy.Explicit,
      deliver_policy: DeliverPolicy.All,
      ack_wait: this.ackWait,
      // deliver_group: this.queueGroupName // do i need this? i did not have this issue https://globant.udemy.com/course/microservices-with-node-js-and-react/learn/lecture/19124592#questions/12755303 @7:00
    });

    const consumer = await this.jsClient.consumers.get(
      this.stream,
      consumerInfo.name
    );

    while (true) {
      console.log('Waiting for messages...');
      const messages = await consumer.consume();
      try {
        for await (const msg of messages) {
          console.log(
            `Message received: ${this.subject} / ${this.queueGroupName} / ${this.stream}`
          );
          const parsedData = msg.string();
          console.log(msg.seq, msg.string());
          this.onMessage(parsedData, msg);
          msg.ack();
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
