import { useEffect } from "react";
import { Link } from "wouter";
import { CheckCircle, Home, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Success() {
  useEffect(() => {
    // Optional: You could track this success event for analytics
    // Analytics tracking would go here in production
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-xl shadow-xl p-8 text-center">
        <div className="mb-6">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            🎉 Success!
          </h1>
          <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Your subscription is active
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            Thank you for supporting the Frequency Shift App! Your 7-day free trial has started.
          </p>
        </div>

        <div className="space-y-3">
          <Link href="/" data-testid="button-home">
            <Button className="w-full" size="lg">
              <Home className="w-4 h-4 mr-2" />
              Go to App Dashboard
            </Button>
          </Link>
          
          <Link href="/pricing" data-testid="button-view-subscription">
            <Button variant="outline" className="w-full" size="lg">
              <Calendar className="w-4 h-4 mr-2" />
              View Subscription Details
            </Button>
          </Link>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            You can now access all premium features and start converting your audio files to healing frequencies.
          </p>
        </div>
      </div>
    </div>
  );
}