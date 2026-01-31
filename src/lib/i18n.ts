// Internationalization support for Tamil and English

export type Language = 'en' | 'ta';

export const translations = {
  en: {
    // Navigation
    nav: {
      dashboard: 'Dashboard',
      upload: 'Upload Data',
      predictions: 'Predictions',
      settings: 'Settings',
      logout: 'Logout',
    },
    // Auth
    auth: {
      login: 'Sign In',
      signup: 'Sign Up',
      email: 'Email Address',
      password: 'Password',
      fullName: 'Full Name',
      category: 'Electricity Category',
      forgotPassword: 'Forgot password?',
      noAccount: "Don't have an account?",
      hasAccount: 'Already have an account?',
      createAccount: 'Create Account',
      signingIn: 'Signing in...',
      signingUp: 'Creating account...',
    },
    // Categories
    categories: {
      domestic: 'Domestic',
      commercial: 'Commercial',
      hostel: 'Hostel',
      shop: 'Shop',
    },
    // Dashboard
    dashboard: {
      welcome: 'Welcome',
      totalConsumption: 'Total Consumption',
      avgDaily: 'Avg. Daily',
      predictedBill: 'Predicted Bill',
      savingsPotential: 'Savings Potential',
      units: 'Units',
      last30Days: 'Last 30 Days',
      next10Days: 'Next 10 Days',
      consumptionTrend: 'Consumption Trend',
      costBreakdown: 'Cost Breakdown',
      aiInsights: 'AI Insights',
      predictions: '10-Day Forecast',
    },
    // Upload
    upload: {
      title: 'Upload Consumption Data',
      description: 'Upload your electricity consumption history (CSV format)',
      dragDrop: 'Drag and drop your CSV file here',
      or: 'or',
      browse: 'Browse Files',
      format: 'CSV Format: date, units_consumed',
      processing: 'Processing...',
      success: 'Data uploaded successfully!',
      error: 'Error uploading data',
    },
    // Predictions
    predictions: {
      title: '10-Day Power Forecast',
      generating: 'Generating AI predictions...',
      predicted: 'Predicted',
      actual: 'Actual',
      cost: 'Estimated Cost',
      confidence: 'Confidence',
      slabBreakdown: 'Slab Breakdown',
      regenerate: 'Regenerate Forecast',
    },
    // Recommendations
    recommendations: {
      title: 'Smart Recommendations',
      peakHours: 'Peak Hour Alert',
      savings: 'Savings Opportunity',
      billShock: 'Bill Alert',
      tips: 'Energy Tips',
    },
    // Common
    common: {
      loading: 'Loading...',
      error: 'An error occurred',
      retry: 'Retry',
      save: 'Save',
      cancel: 'Cancel',
      rupees: '₹',
      kWh: 'kWh',
    },
  },
  ta: {
    // Navigation
    nav: {
      dashboard: 'டாஷ்போர்டு',
      upload: 'தரவு பதிவேற்றம்',
      predictions: 'கணிப்புகள்',
      settings: 'அமைப்புகள்',
      logout: 'வெளியேறு',
    },
    // Auth
    auth: {
      login: 'உள்நுழைக',
      signup: 'பதிவு செய்க',
      email: 'மின்னஞ்சல் முகவரி',
      password: 'கடவுச்சொல்',
      fullName: 'முழு பெயர்',
      category: 'மின்சார வகை',
      forgotPassword: 'கடவுச்சொல் மறந்துவிட்டதா?',
      noAccount: 'கணக்கு இல்லையா?',
      hasAccount: 'ஏற்கனவே கணக்கு உள்ளதா?',
      createAccount: 'கணக்கை உருவாக்கு',
      signingIn: 'உள்நுழைகிறது...',
      signingUp: 'கணக்கு உருவாக்குகிறது...',
    },
    // Categories
    categories: {
      domestic: 'வீட்டு பயன்பாடு',
      commercial: 'வணிக பயன்பாடு',
      hostel: 'விடுதி',
      shop: 'கடை',
    },
    // Dashboard
    dashboard: {
      welcome: 'வணக்கம்',
      totalConsumption: 'மொத்த நுகர்வு',
      avgDaily: 'சராசரி தினசரி',
      predictedBill: 'கணிக்கப்பட்ட பில்',
      savingsPotential: 'சேமிப்பு வாய்ப்பு',
      units: 'யூனிட்கள்',
      last30Days: 'கடந்த 30 நாட்கள்',
      next10Days: 'அடுத்த 10 நாட்கள்',
      consumptionTrend: 'நுகர்வு போக்கு',
      costBreakdown: 'செலவு விவரம்',
      aiInsights: 'AI நுண்ணறிவுகள்',
      predictions: '10-நாள் கணிப்பு',
    },
    // Upload
    upload: {
      title: 'நுகர்வு தரவு பதிவேற்றம்',
      description: 'உங்கள் மின்சார நுகர்வு வரலாற்றை பதிவேற்றவும் (CSV வடிவம்)',
      dragDrop: 'உங்கள் CSV கோப்பை இங்கே இழுக்கவும்',
      or: 'அல்லது',
      browse: 'கோப்புகளை உலாவுக',
      format: 'CSV வடிவம்: தேதி, யூனிட்கள்',
      processing: 'செயலாக்குகிறது...',
      success: 'தரவு வெற்றிகரமாக பதிவேற்றப்பட்டது!',
      error: 'தரவு பதிவேற்றத்தில் பிழை',
    },
    // Predictions
    predictions: {
      title: '10-நாள் மின்சார கணிப்பு',
      generating: 'AI கணிப்புகளை உருவாக்குகிறது...',
      predicted: 'கணிக்கப்பட்டது',
      actual: 'உண்மையான',
      cost: 'மதிப்பிடப்பட்ட செலவு',
      confidence: 'நம்பகத்தன்மை',
      slabBreakdown: 'ஸ்லாப் விவரம்',
      regenerate: 'மீண்டும் கணி',
    },
    // Recommendations
    recommendations: {
      title: 'ஸ்மார்ட் பரிந்துரைகள்',
      peakHours: 'உச்ச நேர எச்சரிக்கை',
      savings: 'சேமிப்பு வாய்ப்பு',
      billShock: 'பில் எச்சரிக்கை',
      tips: 'ஆற்றல் குறிப்புகள்',
    },
    // Common
    common: {
      loading: 'ஏற்றுகிறது...',
      error: 'பிழை ஏற்பட்டது',
      retry: 'மீண்டும் முயற்சிக்கவும்',
      save: 'சேமி',
      cancel: 'ரத்துசெய்',
      rupees: '₹',
      kWh: 'kWh',
    },
  },
};

export const getTranslation = (lang: Language) => translations[lang];
