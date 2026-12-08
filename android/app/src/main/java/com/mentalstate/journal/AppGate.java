package com.mentalstate.journal;

/** In-memory capability; no persisted unlocked state. */
final class AppGate {
    private boolean unlocked;
    private long generation;
    synchronized long unlock() {
        unlocked = true;
        return ++generation;
    }
    synchronized void lock() {
        unlocked = false;
        generation++;
    }
    synchronized boolean permits(long token) {
        return unlocked && generation == token;
    }
}
