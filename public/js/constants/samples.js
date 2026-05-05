export const SAMPLES = {
  c: {
    factorial: `#include <stdio.h>

int factorial(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * factorial(n - 1);
}

int main() {
    int num = 5;
    int result = factorial(num);
    printf("Factorial = %d\\n", result);
    return 0;
}`,
    fibonacci: `#include <stdio.h>

int fibonacci(int n) {
    if (n == 0) return 0;
    if (n == 1) return 1;
    int a = 0;
    int b = 1;
    for (int i = 2; i <= n; i++) {
        int temp = a + b;
        a = b;
        b = temp;
    }
    return b;
}

int main() {
    int x = 10;
    printf("Result: %d\\n", fibonacci(x));
    return 0;
}`,
    class: `#include <stdio.h>

struct Rectangle {
    float width;
    float height;
};

float area(struct Rectangle r) {
    return r.width * r.height;
}

float perimeter(struct Rectangle r) {
    return 2 * (r.width + r.height);
}

int main() {
    struct Rectangle rect;
    rect.width = 5.0;
    rect.height = 3.0;
    printf("Area: %f\\n", area(rect));
    return 0;
}`,
    errors: `#include <stdio.h>

int calculate(int a, int b) {
    int result = a + b;
    float ratio = a / b;
    return undeclaredVar + result;
}

int main() {
    int x = 10;
    int x = 20;
    char name = "hello";
    printf("Value: %d\\n", calculate(x, 5, 99));
    return 0;
}`
  },
  python: {
    factorial: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

def main():
    num = 5
    result = factorial(num)
    print("Factorial =", result)

main()`,
    fibonacci: `def fibonacci(n):
    if n == 0:
        return 0
    if n == 1:
        return 1
    a = 0
    b = 1
    for i in range(2, n + 1):
        temp = a + b
        a = b
        b = temp
    return b

x = 10
result = fibonacci(x)
print("Fibonacci:", result)`,
    class: `class Animal:
    def __init__(self, name, sound):
        self.name = name
        self.sound = sound

    def speak(self):
        return self.name + " says " + self.sound

class Dog(Animal):
    def fetch(self, item):
        return self.name + " fetched " + item

dog = Dog("Rex", "woof")
print(dog.speak())
print(dog.fetch("ball"))`,
    errors: `def broken_func(x, y):
    result = x + undeclared_var
    return result

def another(a):
    for i in range(10):
        value = a * i

name = "world"
total = name + 42
broken_func(1, 2, 3, 4)`
  },
  java: {
    factorial: `public class Factorial {
    public static int factorial(int n) {
        if (n <= 1) {
            return 1;
        }
        return n * factorial(n - 1);
    }

    public static void main(String[] args) {
        int num = 5;
        int result = factorial(num);
        System.out.println("Factorial = " + result);
    }
}`,
    fibonacci: `public class Fibonacci {
    public static int fibonacci(int n) {
        if (n == 0) return 0;
        if (n == 1) return 1;
        int a = 0;
        int b = 1;
        for (int i = 2; i <= n; i++) {
            int temp = a + b;
            a = b;
            b = temp;
        }
        return b;
    }

    public static void main(String[] args) {
        int x = 10;
        System.out.println("Result: " + fibonacci(x));
    }
}`,
    class: `public class Rectangle {
    private float width;
    private float height;

    public Rectangle(float width, float height) {
        this.width = width;
        this.height = height;
    }

    public float area() {
        return width * height;
    }

    public float perimeter() {
        return 2 * (width + height);
    }

    public static void main(String[] args) {
        Rectangle rect = new Rectangle(5.0f, 3.0f);
        System.out.println("Area: " + rect.area());
    }
}`,
    errors: `public class Errors {
    public static int calc(int a, int b) {
        int result = a + b;
        String msg = 42;
        return unknownVar + result;
    }

    public static void main(String[] args) {
        int x = 10;
        int x = 20;
        calc(x, 5, 99);
    }
}`
  }
};
