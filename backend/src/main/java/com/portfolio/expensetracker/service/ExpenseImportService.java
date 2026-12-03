package com.portfolio.expensetracker.service;

import com.portfolio.expensetracker.dto.ExpenseImportRequest;
import com.portfolio.expensetracker.dto.ExpenseRequest;
import com.portfolio.expensetracker.entity.User;
import com.portfolio.expensetracker.entity.TransactionType;
import com.portfolio.expensetracker.exception.ResourceNotFoundException;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashSet;

@Service
public class ExpenseImportService {
    private final ExpenseService expenses;
    private final EntityManager entityManager;
    private final WalletService wallets;

    public ExpenseImportService(ExpenseService expenses, EntityManager entityManager, WalletService wallets) {
        this.expenses = expenses;
        this.wallets = wallets;
        this.entityManager = entityManager;
    }

    public record Result(int imported, int skipped) {}
    private record Fingerprint(TransactionType type, BigDecimal amount, String description,
                               LocalDate date, Long categoryId, Long walletId) {}

    @Transactional
    public Result importRows(Long ownerId, ExpenseImportRequest request) {
        // Serialize imports for this account: retries and concurrent imports cannot add the same row twice.
        if (entityManager.find(User.class, ownerId, LockModeType.PESSIMISTIC_WRITE) == null)
            throw new ResourceNotFoundException("Bu kayıt bulunamadı.");
        var seen = new HashSet<Fingerprint>();
        for (var row : expenses.getAll(ownerId, null)) {
            seen.add(new Fingerprint(row.type(), row.amount().stripTrailingZeros(),
                    row.description().trim(), row.expenseDate(), row.categoryId(), row.walletId()));
        }
        int imported = 0;
        for (ExpenseRequest row : request.rows()) {
            var fingerprint = new Fingerprint(row.type(), row.amount().stripTrailingZeros(),
                    row.description().trim(), row.expenseDate(), row.categoryId(), wallets.resolve(ownerId, row.walletId()).getId());
            if (!seen.add(fingerprint)) continue;
            // Reuses ownership checks. Any invalid category rolls back the entire batch.
            expenses.create(ownerId, row);
            imported++;
        }
        return new Result(imported, request.rows().size() - imported);
    }
}
