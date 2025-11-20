import React, { Component } from 'react';

interface EventWatcherProps {
    target?: EventTarget | null;
    events?: string[];
    onEventFired: (e: Event) => void;
}

const EMPTY_ARRAY: string[] = [];
class EventWatcher extends Component<EventWatcherProps, {}> {
    _triggerCallback: (e: Event) => void;

    constructor(props: EventWatcherProps) {
        super(props);

        this._triggerCallback = e => this.props.onEventFired(e);
    }

    addViewerEvents(target: EventTarget, events: string[]) {
        events.forEach(e => target.addEventListener(e, this._triggerCallback));
    }

    removeViewerEvents(target: EventTarget, events: string[]) {
        events.forEach(e => target.removeEventListener(e, this._triggerCallback));
    }

    updateEventRegistration(prevProps: EventWatcherProps | null = null) {
        const nextProps = this.props;
        const nextTarget = nextProps.target;
        const prevTarget = prevProps && prevProps.target;

        const nextEvents = nextProps.events || EMPTY_ARRAY;
        const prevEvents = (prevProps && prevProps.events) || EMPTY_ARRAY;

        if (nextTarget !== prevTarget) {
            if (prevTarget) {
                this.removeViewerEvents(prevTarget, prevEvents);
            }

            if (nextTarget) {
                this.addViewerEvents(nextTarget, nextEvents);
            }
        } else if (nextTarget && nextEvents !== prevEvents && nextEvents.join() !== prevEvents.join()) {
            this.removeViewerEvents(nextTarget, prevEvents);
            this.addViewerEvents(nextTarget, nextEvents);
        }

        return true;
    }

    render() {
        return null;
    }

    componentDidMount() {
        this.updateEventRegistration();
    }

    componentDidUpdate(prevProps: EventWatcherProps) {
        this.updateEventRegistration(prevProps);
    }
}

export { EventWatcher };
