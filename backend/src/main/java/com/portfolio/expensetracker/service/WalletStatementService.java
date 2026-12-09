package com.portfolio.expensetracker.service;

import com.portfolio.expensetracker.entity.*;
import com.portfolio.expensetracker.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
public class WalletStatementService {
    private final WalletService wallets;
    private final ExpenseRepository expenses;
    private final WalletTransferRepository transfers;
    public WalletStatementService(WalletService wallets, ExpenseRepository expenses, WalletTransferRepository transfers) {
        this.wallets = wallets; this.expenses = expenses; this.transfers = transfers;
    }
    public enum Kind { ALL, INCOME, EXPENSE, TRANSFER_IN, TRANSFER_OUT }
    private record Movement(Long id, int sourceOrder, LocalDate date, Kind kind, String description,
                            String category, String counterparty, boolean counterpartyDefault, BigDecimal amount) {}
    public record Entry(String key, LocalDate date, Kind type, String description, String category,
                        String counterparty, boolean counterpartyDefault, BigDecimal amount, BigDecimal balance) {}
    public record Statement(Long walletId, String walletName, boolean defaultWallet, LocalDate from, LocalDate to,
                            Kind type, String search, BigDecimal openingBalance, BigDecimal closingBalance,
                            BigDecimal moneyIn, BigDecimal moneyOut, int periodCount, List<Entry> entries) {}

    @Transactional(readOnly=true, isolation=Isolation.REPEATABLE_READ)
    public Statement get(Long ownerId, Long walletId, LocalDate from, LocalDate to, Kind type, String search) {
        Wallet wallet = wallets.resolve(ownerId, walletId);
        if (from != null && (from.getYear() < 1900 || from.getYear() > 9999)
            || to != null && (to.getYear() < 1900 || to.getYear() > 9999)
            || from != null && to != null && from.isAfter(to))
            throw new IllegalArgumentException("Ekstre tarih aralığı geçersiz.");
        String query = search == null ? "" : search.trim();
        if (query.length() > 200) throw new IllegalArgumentException("Arama en fazla 200 karakter olabilir.");
        String needle = query.toLowerCase(Locale.ROOT);
        List<Movement> ledger = new ArrayList<>();
        for (Expense e : expenses.findByCategory_Owner_IdOrderByExpenseDateDescIdDesc(ownerId)) {
            if (!e.getWallet().getId().equals(walletId)) continue;
            boolean income = e.getType() == TransactionType.INCOME;
            ledger.add(new Movement(e.getId(), 0, e.getExpenseDate(), income ? Kind.INCOME : Kind.EXPENSE,
                    e.getDescription(), e.getCategory().getName(), null, false, income ? e.getAmount() : e.getAmount().negate()));
        }
        for (WalletTransfer transfer : transfers.findByOwner_IdOrderByTransferDateDescIdDesc(ownerId)) {
            boolean outgoing = transfer.getSource().getId().equals(walletId);
            if (!outgoing && !transfer.getDestination().getId().equals(walletId)) continue;
            Wallet other = outgoing ? transfer.getDestination() : transfer.getSource();
            ledger.add(new Movement(transfer.getId(), 1, transfer.getTransferDate(), outgoing ? Kind.TRANSFER_OUT : Kind.TRANSFER_IN,
                    transfer.getDescription(), null, other.getName(), other.isDefaultWallet(),
                    outgoing ? transfer.getAmount().negate() : transfer.getAmount()));
        }
        // Date-only records: on the same date, transactions precede transfers, then IDs ascend.
        ledger.sort(Comparator.comparing(Movement::date).thenComparingInt(Movement::sourceOrder).thenComparing(Movement::id));
        BigDecimal running = wallet.getOpeningBalance(), opening = running, in = BigDecimal.ZERO, out = BigDecimal.ZERO;
        List<Entry> entries = new ArrayList<>();
        int periodCount = 0;
        for (Movement m : ledger) {
            if (to != null && m.date().isAfter(to)) break;
            running = running.add(m.amount());
            if (from != null && m.date().isBefore(from)) { opening = running; continue; }
            periodCount++;
            if (m.amount().signum() > 0) in = in.add(m.amount()); else out = out.subtract(m.amount());
            // Filtering must never recalculate the real running balance or period totals.
            if (type != Kind.ALL && type != m.kind()) continue;
            if (!m.description().toLowerCase(Locale.ROOT).contains(needle)) continue;
            entries.add(new Entry(m.sourceOrder() + "-" + m.id(), m.date(), m.kind(), m.description(),
                    m.category(), m.counterparty(), m.counterpartyDefault(), m.amount(), running));
        }
        return new Statement(walletId, wallet.getName(), wallet.isDefaultWallet(), from, to, type, query,
                opening, running, in, out, periodCount, entries);
    }
}
