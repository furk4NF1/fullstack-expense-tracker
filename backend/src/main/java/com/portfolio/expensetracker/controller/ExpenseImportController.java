package com.portfolio.expensetracker.controller;

import com.portfolio.expensetracker.dto.ExpenseImportRequest;
import com.portfolio.expensetracker.service.ExpenseImportService;
import com.portfolio.expensetracker.security.AppUserPrincipal;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/expenses/import")
public class ExpenseImportController {
    private final ExpenseImportService service;
    public ExpenseImportController(ExpenseImportService service) { this.service = service; }

    @PostMapping
    public ExpenseImportService.Result importRows(@Valid @RequestBody ExpenseImportRequest request,
                                                  @AuthenticationPrincipal AppUserPrincipal principal) {
        return service.importRows(principal.getId(), request);
    }
}
