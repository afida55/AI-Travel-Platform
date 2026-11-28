
package com.aitravel.service;

import com.aitravel.entity.BookingItem;
import com.aitravel.entity.Notification;
import com.aitravel.repository.BookingItemRepository;
import com.aitravel.repository.NotificationRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
public class TravelReminderScheduler {

    private static final Logger log =
            LoggerFactory.getLogger(TravelReminderScheduler.class);

    // Beijing, China time (UTC+08:00).
    private static final ZoneId REMINDER_ZONE =
            ZoneId.of("Asia/Shanghai");

    private final BookingItemRepository bookingItems;
    private final NotificationRepository notifications;

    public TravelReminderScheduler(
            BookingItemRepository bookingItems,
            NotificationRepository notifications
    ) {
        this.bookingItems = bookingItems;
        this.notifications = notifications;
    }

    // Runs every hour according to Beijing time.
    @Scheduled(cron = "0 0 * * * *", zone = "Asia/Shanghai")
    @Transactional
    public void sendTravelReminders() {

        LocalDate today = LocalDate.now(REMINDER_ZONE);

        log.info(
                "Travel reminder scheduler started. Beijing date: {}",
                today
        );

        // Send reminders 3 days and 1 day before travel.
        sendRemindersForDate(today.plusDays(3), 3);
        sendRemindersForDate(today.plusDays(1), 1);

        log.info("Travel reminder scheduler finished.");
    }

    private void sendRemindersForDate(
            LocalDate travelDate,
            int daysBefore
    ) {

        List<BookingItem> upcomingItems =
                bookingItems.findByTravelDateAndBooking_StatusIn(
                        travelDate.toString(),
                        List.of("Paid", "Confirmed")
                );

        log.info(
                "Found {} eligible booking items for {}-day reminders. Travel date: {}",
                upcomingItems.size(),
                daysBefore,
                travelDate
        );

        for (BookingItem item : upcomingItems) {

            // Prevent duplicate reminders.
            boolean alreadySent =
                    notifications.existsTravelReminder(
                            item.getId(),
                            daysBefore
                    );

            if (alreadySent) {
                log.info(
                        "Reminder already exists for booking item {}. Skipping.",
                        item.getId()
                );
                continue;
            }

            String itemTitle = item.getTitle();

            if (itemTitle == null || itemTitle.isBlank()) {
                itemTitle = "your booked trip";
            }

            Notification notification = new Notification();

            notification.setUser(item.getBooking().getUser());
            notification.setBookingItem(item);
            notification.setReminderDaysBefore(daysBefore);
            notification.setType("TRAVEL_REMINDER");
            notification.setRead(false);

            if (daysBefore == 3) {

                notification.setTitle("Your trip is coming soon!");

                notification.setMessage(
                        "Your trip for " + itemTitle
                                + " is in 3 days. Get ready for your adventure!"
                );

            } else {

                notification.setTitle("Your travel day is tomorrow!");

                notification.setMessage(
                        "Your trip for " + itemTitle
                                + " starts tomorrow. Have a wonderful journey!"
                );
            }

            notifications.save(notification);

            log.info(
                    "Created {}-day travel reminder for booking item {} (booking ID {}).",
                    daysBefore,
                    item.getId(),
                    item.getBooking().getId()
            );
        }
    }
}
