export type MessagingThreadLoadOlderMessagesResponseNoMessages = {
    type: "no_messages";
};

export type MessagingThreadLoadOlderMessagesResponseTryAgain = {
    type: "try_again";
};

export type MessagingThreadLoadOlderMessagesResponseNewMessages = {
    type: "new_messages";
    onReady: () => void;
};

export type MessagingThreadLoadOlderMessagesResponse =
    MessagingThreadLoadOlderMessagesResponseNoMessages |
    MessagingThreadLoadOlderMessagesResponseTryAgain |
    MessagingThreadLoadOlderMessagesResponseNewMessages;
