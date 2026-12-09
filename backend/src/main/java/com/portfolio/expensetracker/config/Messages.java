package com.portfolio.expensetracker.config;

import org.springframework.context.i18n.LocaleContextHolder;
import java.util.Locale;
import java.util.Map;

public final class Messages {
    private Messages() {}
    private static final Map<String,String> EN = Map.ofEntries(
        Map.entry("Arama en fazla 200 karakter olabilir.", "Search must not exceed 200 characters."),
        Map.entry("Ekstre tarih aralığı geçersiz.", "Invalid statement date range."),
        Map.entry("Bu transfer isteği farklı bilgilerle zaten kullanılmış.", "This transfer request was already used with different details."),
        Map.entry("Transfer tarihi 1900–9999 yılları arasında olmalı.", "Transfer date must be between years 1900 and 9999."),
        Map.entry("İki farklı cüzdan seçmelisin.", "Choose two different wallets."),
        Map.entry("Cüzdan bulunamadı.", "Wallet not found."),
        Map.entry("Bu isimde bir cüzdan zaten var.", "A wallet with this name already exists."),
        Map.entry("E-posta adresi gerekli.", "Email address is required."),
        Map.entry("Hedef başka bir sekmede değişti. Listeyi yenileyip tekrar dene.", "This goal was changed in another tab. Refresh the list and try again."),
        Map.entry("Birikim hedefi bulunamadı.", "Savings goal not found."),
        Map.entry("Hedef tarihi 1900–9999 yılları arasında olmalı.", "Target date must be between years 1900 and 9999."),
        Map.entry("Tekrarlayan işlem bulunamadı.", "Recurring transaction not found."),
        Map.entry("Seçilen kategori bulunamadı.", "Selected category not found."),
        Map.entry("E-posta ile şifre sıfırlama henüz etkinleştirilmedi.", "Email password recovery has not been enabled yet."),
        Map.entry("Çok fazla deneme. 15 dakika sonra tekrar dene.", "Too many attempts. Try again in 15 minutes."),
        Map.entry("Şifre en fazla 72 bayt olabilir.", "Password must be no more than 72 UTF-8 bytes."),
        Map.entry("Bağlantı geçersiz veya süresi dolmuş. Yeni bağlantı iste.", "This link is invalid or expired. Request a new link."),
        Map.entry("Hesap bulunamadı.", "Account not found."),
        Map.entry("Bu kayıt bulunamadı.", "Transaction not found."),
        Map.entry("Bu e-posta adresi kullanılamıyor.", "This email address cannot be used."),
        Map.entry("Bu e-posta adresiyle bir hesap zaten var.", "An account with this email address already exists."),
        Map.entry("Şifre 72 bayttan kısa olmalı; daha uzun bir şifre seç.", "Password must be no more than 72 UTF-8 bytes."),
        Map.entry("Bu isimde bir kategori zaten var.", "A category with this name already exists."),
        Map.entry("Bu isimde başka bir kategori zaten var.", "Another category with this name already exists."),
        Map.entry("Bu kategori bir işlemde, bütçede veya tekrarlayan işlemde kullanılıyor. Önce ilgili kaydı değiştir.", "This category is used by a transaction, budget or recurring template. Update those records first."),
        Map.entry("Kategori bulunamadı.", "Category not found."),
        Map.entry("Oturum açman gerekiyor.", "Please sign in."),
        Map.entry("E-posta ya da şifre hatalı.", "Incorrect email or password."),
        Map.entry("Bu e-posta adresiyle etkin bir hesap varsa sıfırlama bağlantısı gönderilecek. Gelen kutunu ve spam klasörünü kontrol et.", "If an active account exists with this email, a reset link will be sent. Check your inbox and spam folder."),
        Map.entry("Şifren yenilendi. Yeni şifrenle giriş yapabilirsin.", "Your password has been reset. Sign in with your new password."),
        Map.entry("Gönderilen bilgileri kontrol edin.", "Please check the submitted information."),
        Map.entry("İstek biçimi geçersiz. Tarih YYYY-AA-GG, ay YYYY-AA biçiminde olmalı.", "Invalid request format. Use YYYY-MM-DD for dates and YYYY-MM for months."),
        Map.entry("Kategori adı boş olamaz.", "Category name is required."),
        Map.entry("Kategori adı en fazla 80 karakter olabilir.", "Category name must be no more than 80 characters."),
        Map.entry("Kategori rengi seçilmelidir.", "Select a category color."),
        Map.entry("Renk #RRGGBB biçiminde olmalıdır.", "Color must use the #RRGGBB format."),
        Map.entry("Geçerli bir e-posta adresi gir.", "Enter a valid email address."),
        Map.entry("Şifre gerekli.", "Password is required."),
        Map.entry("Şifre çok uzun.", "Password is too long."),
        Map.entry("E-posta adresi çok uzun.", "Email address is too long."),
        Map.entry("Şifre 10–72 karakter arasında olmalı.", "Password must be between 10 and 72 characters."),
        Map.entry("Gıda", "Food"),
        Map.entry("Ulaşım", "Transport"),
        Map.entry("Faturalar", "Bills"),
        Map.entry("Sağlık", "Health"),
        Map.entry("Eğlence", "Entertainment"),
        Map.entry("Diğer", "Other")
    );
    public static boolean english() { return "en".equals(LocaleContextHolder.getLocale().getLanguage()); }
    public static boolean english(String header) {
        try {
            if (header == null) return false;
            Locale match = Locale.lookup(Locale.LanguageRange.parse(header), java.util.List.of(Locale.ENGLISH, Locale.forLanguageTag("tr")));
            return Locale.ENGLISH.equals(match);
        } catch (IllegalArgumentException e) { return false; }
    }
    public static String text(String value) {
        if (value == null) return english() ? "Unable to complete the request." : "İstek tamamlanamadı.";
        return english() ? EN.getOrDefault(value,value) : value;
    }
}
