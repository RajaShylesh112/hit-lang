# Browser storage knowledge

## Local storage

### Description

Browser key-value storage persisted per origin.

### Block diagram

```text
[Application] --> [localStorage] --> [Storage for this origin]
```

### Explanation

The browser or user can clear stored data. Review the threat model before storing sensitive content.

### Sources

- [Window.localStorage, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)

## IndexedDB

### Description

An asynchronous browser database for structured records.

### Sources

- [IndexedDB API, MDN](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
