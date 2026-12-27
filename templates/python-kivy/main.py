# {{APP_NAME}} — {{SIGNATURE}}
from kivy.app import App
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.label import Label
from kivy.uix.button import Button


class KeleGnPythonApp(App):
    def build(self):
        self.count = 0
        layout = BoxLayout(orientation="vertical", padding=30, spacing=15)
        self.label = Label(
            text="{{APP_NAME}}\nID : {{APP_ID}}\nCompteur : 0\n\n{{SIGNATURE}}",
            halign="center",
        )
        btn = Button(text="Incrémenter (+1)", size_hint=(1, 0.3))
        btn.bind(on_press=self.increment)
        layout.add_widget(self.label)
        layout.add_widget(btn)
        return layout

    def increment(self, _instance):
        self.count += 1
        self.label.text = f"{{APP_NAME}}\nID : {{APP_ID}}\nCompteur : {self.count}\n\n{{SIGNATURE}}"


if __name__ == "__main__":
    KeleGnPythonApp().run()
